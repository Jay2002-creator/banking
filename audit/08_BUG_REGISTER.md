# Formal Defect Register & Bug Index
**System Under Audit:** Nobles Credit Cooperative Society Limited  
**Audit Stage:** Codebase Inspection, Static Tracing & Security Review  

This document catalogs every defect, accounting inconsistency, and security vulnerability discovered during the comprehensive audit. Each entry includes its root-cause analysis, exact code location, steps to reproduce, impact, and proposed code remediation.

---

## Defect Summary Table

| Defect ID | Module | Severity | Title | Impact Area |
| :--- | :--- | :---: | :--- | :--- |
| **`BUG-AUTH-01`** | Auth / Member Portal | 🔴 **CRITICAL** | Missing `mongoose` import in `src/auth.js` | Member authentication crashes with 500 |
| **`BUG-AUTH-02`** | Middleware / Routing | 🔴 **CRITICAL** | Middleware misroutes `/api/member/*` to HTML dashboard | Member portal data retrieval completely broken |
| **`BUG-FIN-01`** | Loans / Accounting | 🔴 **CRITICAL** | Loan disbursement via `ACCOUNT_CREDIT` skips member savings account | Disbursed funds never credited to member |
| **`BUG-FIN-02`** | Loans / Repayments | 🟠 **HIGH** | Loan EMI payment via `TRANSFER` mutates balance without `Transaction` record | Passbook & account statement missing EMI debit |
| **`BUG-FIN-03`** | Savings / Approvals | 🟠 **HIGH** | Checker rejection of transfer-funded deposit traps member savings balance | Available balance permanently reduced |
| **`BUG-FIN-04`** | Cash / Teller / Vault | 🟠 **HIGH** | Vault-to-teller transfer erroneously deducts from teller session | Double deduction on vault disbursement |
| **`BUG-FIN-05`** | Reversals / Loans | 🟠 **HIGH** | Brittle 60-second window in loan reversal causes silent subledger failure | Loan outstanding principal not restored on reversal |
| **`BUG-FIN-06`** | Teller / Vault / GL | 🟡 **MEDIUM** | Vault manual cash posting creates no Journal Voucher in GL | GL Cash/Bank out of sync with Vault table |
| **`BUG-SEC-01`** | Security / Middleware | 🟡 **MEDIUM** | Unauthenticated API requests receive 307 HTML redirect instead of 401 JSON | Frontend syntax crash on session expiry |
| **`BUG-SEC-02`** | Security / Headers | 🟡 **MEDIUM** | Missing HTTP security headers (CSP, HSTS, X-Frame-Options) | Vulnerable to clickjacking and MIME sniffing |
| **`BUG-SEC-03`** | Security / Dual-Control | 🟡 **MEDIUM** | Super Admin direct auto-posting bypasses segregation of duties | Single user can create & approve self-transactions |
| **`BUG-UX-01`** | UI / Error Handling | 🟡 **MEDIUM** | Unhandled JSON parsing errors display raw syntax errors in UI toasts | Degraded user experience on error |
| **`BUG-PERF-01`** | Database / Indexes | 🟢 **LOW** | Missing compound indexes on high-volume aggregation queries | Degraded query latency as ledger scales |
| **`BUG-DATA-01`** | Database / Integrity | 🟢 **LOW** | Member soft-deletion does not validate active child accounts or cascade | Orphaned active savings and loans |

---

## Detailed Defect Reports

### BUG-AUTH-01: Missing `mongoose` Import in `src/auth.js`
- **Severity:** 🔴 **CRITICAL**
- **Subsystem:** Authentication / Member Self-Service Portal
- **File Location:** [`src/auth.js` (lines 58–60)](file:///c:/Users/windo\Documents\GitHub\banking\src\auth.js#L58-L60)
- **Root Cause:** In `src/auth.js`, line 59 calls `const MemberPortalAccount = mongoose.model('MemberPortalAccount');`, but `mongoose` is never imported at the top of the module.
- **Steps to Reproduce:**
  1. Open `/login`.
  2. Enter valid Member Portal credentials (mobile/email and password).
  3. Submit login form.
  4. Node.js runtime throws: `ReferenceError: mongoose is not defined at authorize (src/auth.js:59:43)`.
- **Expected Behavior:** System queries `MemberPortalAccount` and returns authenticated user object with `roleCode: 'MEMBER'`.
- **Actual Behavior:** Uncaught 500 exception; user receives generic "Configuration error" toast.
- **Proposed Fix:**
  Add `import mongoose from 'mongoose';` at line 5 of `src/auth.js`.

---

### BUG-AUTH-02: Next.js Middleware Misrouting `/api/member/*` Calls
- **Severity:** 🔴 **CRITICAL**
- **Subsystem:** Middleware / Member Portal API
- **File Location:** [`src/middleware.js` (lines 48–58)](file:///c:/Users/windo\Documents\GitHub\banking\src\middleware.js#L48-L58)
- **Root Cause:**
  ```javascript
  const role = req.auth?.user?.roleCode;
  const isMemberPath = nextUrl.pathname.startsWith('/member');
  if (role === 'MEMBER' && !isMemberPath) {
    return NextResponse.redirect(new URL('/member/dashboard', nextUrl));
  }
  ```
  When a logged-in member's browser calls `fetch('/api/member/dashboard')`, `nextUrl.pathname` is `/api/member/dashboard`. Because it does not start with `/member`, `isMemberPath` is `false`. The middleware intercepts the API call and returns an HTTP 307 redirect to the HTML page `/member/dashboard`.
- **Steps to Reproduce:**
  1. Log in as a member.
  2. Navigate to `/member/dashboard`.
  3. Frontend triggers `fetch('/api/member/dashboard')`.
  4. Response is the HTML document instead of JSON.
  5. `response.json()` throws: `SyntaxError: Unexpected token '<', "<!DOCTYPE "... is not valid JSON`.
- **Proposed Fix:**
  ```javascript
  const isMemberPath = nextUrl.pathname.startsWith('/member') || nextUrl.pathname.startsWith('/api/member');
  ```

---

### BUG-FIN-01: Loan Disbursement via `ACCOUNT_CREDIT` Leaves Member Savings Untouched
- **Severity:** 🔴 **CRITICAL**
- **Subsystem:** Lending / Accounting Subledger Synchronization
- **File Location:** [`src/services/LoanAccountService.js` (lines 108–134)](file:///c:/Users/windo\Documents\GitHub\banking\src\services\LoanAccountService.js#L108-L134)
- **Root Cause:** When `disbursementMode === 'ACCOUNT_CREDIT'`, the service creates a Journal Voucher crediting Account Head `21001` (Savings Deposit Liability). However, it **never updates any `SavingsAccount` document** or inserts a `Transaction` document for the credit.
- **Steps to Reproduce:**
  1. Approve a loan application for member with an active savings account.
  2. Disburse loan with `disbursementMode: 'ACCOUNT_CREDIT'`.
  3. Check General Ledger: Account `21001` is credited with ₹Principal.
  4. Check Member's Savings Account: `currentBalance` and `availableBalance` remain at ₹0.
  5. Check Member's Passbook: No credit transaction appears.
- **Expected Behavior:** Member's savings account balance increases by ₹Principal, and a `LOAN_DISBURSEMENT_CREDIT` transaction is recorded.
- **Actual Behavior:** General ledger liability increases, but member receives no money in their subledger account.
- **Proposed Fix:**
  Locate the member's primary active savings account in `LoanAccountService.disburseLoan`, increment `currentBalance` and `availableBalance` inside the transaction session, and insert a posted `Transaction` record linked to the savings account.

---

### BUG-FIN-02: Loan EMI Repayment via `TRANSFER` Omits `Transaction` Record
- **Severity:** 🟠 **HIGH**
- **Subsystem:** Lending / Savings Subledger Synchronization
- **File Location:** [`src/services/LoanPaymentService.js` (lines 154–171)](file:///c:/Users/windo\Documents\GitHub\banking\src\services\LoanPaymentService.js#L154-L171)
- **Root Cause:**
  When collecting loan repayment via `TRANSFER`, the service decrements `savAcc.currentBalance` and `savAcc.availableBalance` directly:
  ```javascript
  savAcc.currentBalance = Math.max(0, Math.round((savAcc.currentBalance - validated.amount) * 100) / 100);
  savAcc.availableBalance = Math.max(0, Math.round((savAcc.availableBalance - validated.amount) * 100) / 100);
  await savAcc.save({ session });
  ```
  It does **not** insert a record into the `Transaction` collection.
- **Steps to Reproduce:**
  1. Have a member with ₹10,000 savings balance and an active loan.
  2. Record EMI collection of ₹2,000 with mode `TRANSFER`.
  3. Savings balance becomes ₹8,000.
  4. Open `/dashboard/savings-accounts/[id]` or print statement.
  5. The ₹2,000 debit does not appear anywhere in transaction history.
- **Proposed Fix:**
  Insert a posted `Transaction` record with `transactionType: 'SAVINGS_WITHDRAWAL'`, `accountType: 'savings'`, `narration: 'Loan EMI auto-debit for LN-XXXX'`, and `referenceNo: payment.receiptNo`.

---

### BUG-FIN-03: Rejection of Transfer-Funded Deposit Permanently Traps Savings Balance
- **Severity:** 🟠 **HIGH**
- **Subsystem:** Savings Accounts / Approval Workflow
- **File Location:** [`src/services/TransactionService.js` (lines 349–357)](file:///c:/Users/windo\Documents\GitHub\banking\src\services\TransactionService.js#L349-L357)
- **Root Cause:**
  In `rejectTransaction`:
  ```javascript
  // Release hold on available balance if it was a savings withdrawal
  if (transaction.transactionType === 'SAVINGS_WITHDRAWAL') {
    const SavingsAccount = mongoose.model('SavingsAccount');
    const account = await SavingsAccount.findOne({ accountNo: transaction.accountId }).session(session);
    if (account) {
      account.availableBalance += transaction.amount;
      await account.save({ session });
    }
  }
  ```
  Notice that while `cancelTransaction` checks `isSavingsFundedDeposit(transaction)` (for RD/FD/DDS/MIS deposits funded from savings), `rejectTransaction` **only checks `SAVINGS_WITHDRAWAL`**.
- **Steps to Reproduce:**
  1. Member has ₹50,000 in savings.
  2. Teller books ₹20,000 Fixed Deposit funded by transfer from savings.
  3. Savings `availableBalance` becomes ₹30,000 (₹20,000 held).
  4. Checker rejects the transaction in `/dashboard/approvals`.
  5. Status becomes `CANCELLED`.
  6. Savings `availableBalance` remains stuck at ₹30,000 forever!
- **Proposed Fix:**
  In `rejectTransaction`, add:
  ```javascript
  const isSavingsFunded = isSavingsTransferDeposit(transaction);
  if (isSavingsWithdrawal || isSavingsFunded) {
    const savingsAccountNo = isSavingsWithdrawal ? transaction.accountId : transaction.referenceNo;
    ...
  }
  ```

---

### BUG-FIN-04: Vault-to-Teller Transfer Erroneously Deducts from Teller Session
- **Severity:** 🟠 **HIGH**
- **Subsystem:** Cash Management / Vault / Teller Counters
- **File Location:** [`src/services/CashTransferService.js` (lines 47–51, 137–143)](file:///c:/Users/windo\Documents\GitHub\banking\src\services\CashTransferService.js#L47-L51)
- **Root Cause:**
  In `requestTransfer`, the service verifies that `fromSession.systemBalance >= amount` even for `vault_to_teller`.
  Then in `processTransfer`, line 138 unconditionally executes:
  ```javascript
  const fromSess = await cashSessionRepository.findById(transfer.fromSessionId);
  if (fromSess) {
    fromSess.systemBalance -= transfer.amount;
    await fromSess.save({ session: mongoSession });
  }
  ```
  It then ALSO executes line 175 (`VAULT_OUT`), decrementing vault balance by `amount`.
- **Steps to Reproduce:**
  1. Head Cashier transfers ₹50,000 from Vault to Teller Session #2.
  2. System rejects if Teller #2 has less than ₹50,000.
  3. If approved, Teller #2 balance is decremented by ₹50,000, Vault is decremented by ₹50,000, and Teller #2 is credited by ₹50,000.
  4. Net teller balance change is ₹0 instead of +₹50,000!
- **Proposed Fix:**
  For `vault_to_teller`, `fromSessionId` must be optional (null). Only deduct from `fromSess` when `transferType !== 'vault_to_teller'`.

---

### BUG-FIN-05: Brittle 60-Second Window in Loan Payment Reversal
- **Severity:** 🟠 **HIGH**
- **Subsystem:** Accounting / Reversals
- **File Location:** [`src/services/ReversalService.js` (lines 287–295)](file:///c:/Users/windo\Documents\GitHub\banking\src\services\ReversalService.js#L287-L295)
- **Root Cause:**
  ```javascript
  const loanPayment = await LoanPayment.findOne({
    loanId: loan._id,
    isDeleted: false,
    createdAt: { $gte: new Date(transaction.approvedAt.getTime() - 60000) },
  });
  ```
  The query assumes the `LoanPayment` was created within 60 seconds prior to `transaction.approvedAt`. If the payment transaction waited in the approval queue for more than 1 minute, `loanPayment` is `null`. The reversal silently skips updating `loan.outstandingPrincipal`.
- **Proposed Fix:**
  Directly store `paymentId` on `transaction.sourceId`, or link `transaction._id` on `LoanPayment.transactionId`. Locate the payment by ID rather than relying on timestamp proximity.

---

### BUG-SEC-01: Unauthenticated API Requests Return 307 HTML Redirect
- **Severity:** 🟡 **MEDIUM**
- **Subsystem:** Security / Middleware
- **File Location:** [`src/middleware.js` (lines 36–45)](file:///c:/Users/windo\Documents\GitHub\banking\src\middleware.js#L36-L45)
- **Root Cause:** When `!isLoggedIn`, middleware unconditionally redirects to `/login` with an HTML redirect.
- **Proposed Fix:**
  Check `if (nextUrl.pathname.startsWith('/api/')) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });` before redirecting.

---

### BUG-SEC-02: Missing HTTP Security Headers
- **Severity:** 🟡 **MEDIUM**
- **Subsystem:** Security / Next.js Configuration
- **File Location:** [`next.config.mjs`](file:///c:/Users/windo\Documents\GitHub\banking\next.config.mjs)
- **Root Cause:** `next.config.mjs` has no `headers()` configuration, exposing the app to clickjacking and MIME-type confusion attacks.
- **Proposed Fix:** Add standard CSP, X-Frame-Options, HSTS, and nosniff headers.

---

### BUG-SEC-03: Super Admin Direct Auto-Posting Bypasses Segregation of Duties
- **Severity:** 🟡 **MEDIUM**
- **Subsystem:** Security / Maker-Checker
- **File Location:** [`src/services/TransactionService.js` (lines 89–96)](file:///c:/Users/windo\Documents\GitHub\banking\src\services\TransactionService.js#L89-L96)
- **Root Cause:** Super Admin role automatically bypasses the approval queue on creation, violating the dual-control principle for high-value transactions.
- **Proposed Fix:** Enforce maker-checker approval for transactions above ₹50,000 even if initiated by Super Admin.

