# Prioritized Remediation Plan & Engineering Roadmap
**System Under Audit:** Nobles Credit Cooperative Society Limited  
**Audit Purpose:** Actionable, Risk-Ranked Engineering Plan to Eliminate Defects and Ensure Regulatory & Financial Soundness  

---

## 1. Roadmap Overview & Timeline

The remediation plan is organized into **five sequential phases** designed to address critical blockers first, followed by accounting integrity, security hardening, user experience, and long-term architectural stability.

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       REMEDIATION IMPLEMENTATION PHASES                     │
├─────────┬───────────────────────────────────────────┬──────────────┬────────┤
│ Phase   │ Focus Area                                │ Target Scope │ Risk   │
├─────────┼───────────────────────────────────────────┼──────────────┼────────┤
│ Phase 1 │ Critical Blockers: Member Login & Routing │ Day 1        │ Low    │
│ Phase 2 │ Core Financial Subledger Synchronization  │ Days 2 – 3   │ High   │
│ Phase 3 │ Security Hardening & HTTP Headers         │ Day 4        │ Medium │
│ Phase 4 │ UI/UX Error Handling & Table Responsiveness│ Day 5       │ Low    │
│ Phase 5 │ Database Compound Indexes & Crons         │ Week 2       │ Low    │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Phase 1 — Critical Blockers: Member Authentication & API Routing (Day 1)

### Objective
Restore full operation of the Member Self-Service Portal by fixing the authentication runtime exception and middleware API request interception.

### Task 1.1: Resolve Missing Mongoose Import in `src/auth.js` (`BUG-AUTH-01`)
- **Target File:** [`src/auth.js`](file:///c:/Users/windo/Documents/GitHub/banking/src/auth.js)
- **Change:** Add `import mongoose from 'mongoose';` at top of file.
- **Diff:**
  ```diff
  --- a/src/auth.js
  +++ b/src/auth.js
  @@ -3,6 +3,7 @@ import Credentials from 'next-auth/providers/credentials';
   import bcrypt from 'bcryptjs';
   import { headers } from 'next/headers';
  +import mongoose from 'mongoose';
  ```
- **Verification:** Log in with member credentials; verify session token returns `roleCode: 'MEMBER'`.

---

### Task 1.2: Fix Middleware Member API Interception (`BUG-AUTH-02`) & 401 JSON Response (`BUG-SEC-01`)
- **Target File:** [`src/middleware.js`](file:///c:/Users/windo/Documents/GitHub/banking/src/middleware.js)
- **Change:**
  1. Return JSON `401 Unauthorized` for unauthenticated requests starting with `/api/`.
  2. Broaden `isMemberPath` to include `/api/member`.
- **Diff:**
  ```diff
  --- a/src/middleware.js
  +++ b/src/middleware.js
  @@ -36,6 +36,12 @@ export default auth((req) => {
      if (!isLoggedIn) {
  +     if (nextUrl.pathname.startsWith('/api/')) {
  +       return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  +     }
        let callbackUrl = nextUrl.pathname;
        if (nextUrl.search) {
          callbackUrl += nextUrl.search;
  @@ -49,8 +55,8 @@ export default auth((req) => {
      if (isLoggedIn) {
        const role = req.auth?.user?.roleCode;
  -     const isMemberPath = nextUrl.pathname.startsWith('/member');
  +     const isMemberPath = nextUrl.pathname.startsWith('/member') || nextUrl.pathname.startsWith('/api/member');
  ```
- **Verification:** Access `/member/dashboard` as a member; verify `/api/member/dashboard` returns 200 JSON data.

---

## 3. Phase 2 — Financial Subledger Synchronization (Days 2 – 3)

### Objective
Ensure complete alignment between the Double-Entry General Ledger and member account subledgers.

### Task 2.1: Credit Member Savings on Loan Disbursement via `ACCOUNT_CREDIT` (`BUG-FIN-01`)
- **Target File:** [`src/services/LoanAccountService.js`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/LoanAccountService.js)
- **Change:** If `disbursementMode === 'ACCOUNT_CREDIT'`, find member's savings account, increment `currentBalance` and `availableBalance`, and insert a posted `Transaction` record inside the active transaction session.
- **Implementation Blueprint:**
  ```javascript
  if (disbursementMode === 'ACCOUNT_CREDIT') {
    const SavingsAccount = mongoose.model('SavingsAccount');
    const Transaction = mongoose.model('Transaction');
    const savingsAcc = await SavingsAccount.findOne({ memberId: application.memberId, status: 'active' }).session(session);
    if (!savingsAcc) {
      throw AppError.validation('Member has no active savings account to receive disbursed funds.');
    }
    savingsAcc.currentBalance += principal;
    savingsAcc.availableBalance += principal;
    await savingsAcc.save({ session });

    const txnNo = await sequenceService.generateTransactionNo(application.branchId, session);
    await Transaction.create([{
      transactionNo: txnNo,
      branchId: application.branchId,
      memberId: application.memberId,
      accountType: 'savings',
      accountId: savingsAcc.accountNo,
      transactionType: 'SAVINGS_DEPOSIT',
      paymentMode: 'TRANSFER',
      amount: principal,
      balanceAfter: savingsAcc.currentBalance,
      narration: `Disbursement credit for loan ${loanNo}`,
      status: 'POSTED',
      approvedBy: userId,
      approvedAt: new Date(),
    }], { session });
  }
  ```

---

### Task 2.2: Insert `Transaction` Record on Loan Repayment via `TRANSFER` (`BUG-FIN-02`)
- **Target File:** [`src/services/LoanPaymentService.js`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/LoanPaymentService.js)
- **Change:** When debiting `SavingsAccount` for an EMI transfer, insert a corresponding `Transaction` record so it appears on the member's passbook and digital statement.
- **Implementation Blueprint:**
  ```javascript
  const Transaction = mongoose.model('Transaction');
  const txnNo = await sequenceService.generateTransactionNo(loan.branchId, session);
  await Transaction.create([{
    transactionNo: txnNo,
    branchId: loan.branchId,
    memberId: loan.memberId,
    accountType: 'savings',
    accountId: savAcc.accountNo,
    transactionType: 'SAVINGS_WITHDRAWAL',
    paymentMode: 'TRANSFER',
    amount: validated.amount,
    balanceAfter: savAcc.currentBalance,
    referenceNo: payment.receiptNo,
    narration: `EMI auto-debit for loan ${loan.loanNo} [Rcpt: ${receiptNo}]`,
    status: 'POSTED',
    approvedBy: userId,
    approvedAt: new Date(),
  }], { session });
  ```

---

### Task 2.3: Release Savings Hold on Checker Rejection of Transfer-Funded Deposit (`BUG-FIN-03`)
- **Target File:** [`src/services/TransactionService.js`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/TransactionService.js)
- **Change:** In `rejectTransaction`, match the hold release logic of `cancelTransaction` by checking `isSavingsTransferDeposit(transaction)`.
- **Diff:**
  ```diff
  --- a/src/services/TransactionService.js
  +++ b/src/services/TransactionService.js
  @@ -348,8 +348,11 @@ export class TransactionService extends BaseService {
  -      // Release hold on available balance if it was a savings withdrawal
  -      if (transaction.transactionType === 'SAVINGS_WITHDRAWAL') {
  +      // Release hold on available balance if it was a savings withdrawal or transfer deposit
  +      const isSavingsWithdrawal = transaction.transactionType === 'SAVINGS_WITHDRAWAL';
  +      const isSavingsFunded = isSavingsTransferDeposit(transaction);
  +      if (isSavingsWithdrawal || isSavingsFunded) {
           const SavingsAccount = mongoose.model('SavingsAccount');
  -        const account = await SavingsAccount.findOne({ accountNo: transaction.accountId }).session(session);
  +        const accountNo = isSavingsWithdrawal ? transaction.accountId : transaction.referenceNo;
  +        const account = await SavingsAccount.findOne({ accountNo }).session(session);
           if (account) {
  ```

---

### Task 2.4: Correct Vault-to-Teller Cash Transfer Logic (`BUG-FIN-04`)
- **Target Files:** [`src/services/CashTransferService.js`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/CashTransferService.js), [`src/schemas/cash.schema.js`](file:///c:/Users/windo/Documents/GitHub/banking/src/schemas/cash.schema.js)
- **Change:**
  1. In `createTransferSchema`, make `fromSessionId` optional if `transferType === 'vault_to_teller'`.
  2. In `requestTransfer`, skip source session balance check when `transferType === 'vault_to_teller'`.
  3. In `processTransfer`, only deduct from `fromSession` when `transferType !== 'vault_to_teller'`.

---

### Task 2.5: Replace Brittle 60-Second Loan Reversal Lookup with Explicit Linking (`BUG-FIN-05`)
- **Target File:** [`src/services/ReversalService.js`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/ReversalService.js)
- **Change:** Link `LoanPayment` and `Transaction` explicitly via `sourceId` or `voucherId`, replacing `createdAt: { $gte: ... - 60000 }` with exact query `{ voucherId: origLedgerEntry.voucherId }`.

---

## 4. Phase 3 — Security Hardening & Compliance (Day 4)

### Objective
Enforce OWASP security standards, prevent clickjacking, eliminate ReDoS vectors, and safeguard dual-control integrity.

### Task 3.1: Configure Security Headers in `next.config.mjs` (`BUG-SEC-02`)
- **Target File:** [`next.config.mjs`](file:///c:/Users/windo/Documents/GitHub/banking/next.config.mjs)
- **Change:** Add `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy`.

---

### Task 3.2: Escape Special Regex Characters in Search API Routes
- **Target Files:** [`src/app/api/members/route.js`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/api/members/route.js), [`src/app/api/loans/route.js`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/api/loans/route.js)
- **Change:** Sanitize search input before creating MongoDB `$regex` filters:
  ```javascript
  const sanitizedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  ```

---

### Task 3.3: Enforce Maker-Checker on Super Admin Transactions Above ₹50,000 (`BUG-SEC-03`)
- **Target File:** [`src/services/TransactionService.js`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/TransactionService.js)
- **Change:** Restrict auto-posting bypass so that transactions $> ₹50,000 created by Super Admin still queue an `ApprovalRequest` for independent review.

---

## 5. Phase 4 — UI/UX Error Handling & Table Enhancements (Day 5)

### Objective
Improve user resilience and ensure high-density accounting tables render cleanly on all viewports.

### Task 4.1: Client-Side Fetch Error Parser (`BUG-UX-01`)
- **Target File:** [`src/lib/api-client.js`](file:///c:/Users/windo/Documents/GitHub/banking/src/lib/)
- **Change:** Create a centralized `apiFetch` wrapper that safely checks `response.headers.get('content-type')?.includes('application/json')` before calling `.json()`, displaying friendly session expired modals if HTML is received.

---

### Task 4.2: Sticky Table Columns & Overflow Containment
- **Target File:** [`src/app/(dashboard)/dashboard/ledger/page.js`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/ledger/page.js)
- **Change:** Add `overflow-x-auto` container with `sticky left-0 bg-white dark:bg-slate-800` on the Voucher Number and Date columns.

---

## 6. Phase 5 — Database Optimization & Production Hardening (Week 2)

### Objective
Ensure scalable query performance as ledger volume expands and set up resilient background crons.

### Task 5.1: Create High-Frequency Compound Indexes (`BUG-PERF-01`)
- **Target Schemas:**
  1. `LedgerEntrySchema.index({ branchId: 1, accountHeadId: 1, entryDate: 1 });`
  2. `TransactionSchema.index({ accountId: 1, status: 1, approvedAt: 1 });`
  3. `LoanScheduleSchema.index({ loanId: 1, paymentStatus: 1, installmentNo: 1 });`

### Task 5.2: External Webhook Cron for Daily Reminders
- **Target File:** [`src/app/api/jobs/overdue-reminders/route.js`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/api/jobs/)
- **Change:** Protect route with `Authorization: Bearer process.env.CRON_SECRET` and schedule via external runner.

