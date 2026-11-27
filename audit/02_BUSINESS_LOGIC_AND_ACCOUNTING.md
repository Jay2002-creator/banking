# Business Logic, Accounting & Financial Calculations Audit
**System Under Audit:** Nobles Credit Cooperative Society Limited  
**Audit Dimension:** Double-Entry Integrity, Subledger Synchronization, Amortization & Financial Mathematics  

---

## 1. Executive Accounting Findings

The accounting engine of Nobles Credit Cooperative Society Limited is built upon a standard double-entry bookkeeping framework using numerical Chart of Accounts codes and Journal Vouchers.

However, our rigorous static analysis and trace of the financial ledger revealed **four critical subledger-to-General-Ledger synchronization defects** and **one mathematical edge-case defect** that threaten the financial reporting and auditability of the institution.

```
┌────────────────────────────────────────────────────────────────────────────┐
│                    FINANCIAL INTEGRITY SCORECARD                           │
├─────────────────────────────────────┬──────────────┬───────────────────────┤
│ Accounting Requirement             │ Compliance   │ Audit Finding         │
├─────────────────────────────────────┼──────────────┼───────────────────────┤
│ Dual-Aspect (Debits = Credits)      │ 100% Passed  │ Enforced via Schema   │
│ Chart of Accounts Classification   │ 100% Passed  │ 5-Digit Standard COA  │
│ Business Date Lockout Enforcement   │ 100% Passed  │ Past-Date Lock Active │
│ Loan Disburse Subledger Sync        │ 🔴 FAILED    │ BUG-FIN-01 (Missing)  │
│ Loan EMI Transfer Subledger Sync    │ 🔴 FAILED    │ BUG-FIN-02 (Missing)  │
│ Transfer-Deposit Reject Release     │ 🔴 FAILED    │ BUG-FIN-03 (Leakage)  │
│ Vault-to-Teller Session Balancing   │ 🔴 FAILED    │ BUG-FIN-04 (Double)   │
│ Loan Payment Reversal Resolution    │ 🔴 FAILED    │ BUG-FIN-05 (Brittle)  │
│ Savings Daily Product Accrual       │ 100% Passed  │ Compliant with RBI    │
│ Loan Amortization Engines           │ 100% Passed  │ Flat & Reducing Match │
└─────────────────────────────────────┴──────────────┴───────────────────────┘
```

---

## 2. Chart of Accounts (COA) Architecture

The application enforces a 5-digit numerical Chart of Accounts categorized into Assets, Liabilities, Equity, Income, and Expenses.

| Code | Account Head Name | Accounting Group | Normal Balance | Purpose / Description |
| :--- | :--- | :--- | :---: | :--- |
| `11001` | **Cash in Hand** | Current Asset | Debit | Physical cash held in teller drawers and branch counter. |
| `11002` | **Cash at Bank** | Current Asset | Debit | Balances held in commercial bank clearing accounts. |
| `12001` | **Loan Receivable** | Current Asset | Debit | Principal outstanding owed by borrowing members. |
| `21001` | **Savings Deposit Liability** | Current Liability | Credit | Demand deposits payable to members on savings accounts. |
| `21002` | **Recurring Deposit Liability**| Current Liability | Credit | Term liability for active Recurring Deposit (RD) accounts. |
| `21003` | **Fixed Deposit Liability** | Non-Current Liab. | Credit | Term liability for active Fixed Deposit (FD) accounts. |
| `21004` | **Daily Deposit Liability (DDS)**| Current Liability | Credit | Liability for daily Pigmy collection accounts. |
| `21005` | **MIS Deposit Liability** | Non-Current Liab. | Credit | Liability for Monthly Income Scheme investments. |
| `31001` | **Share Capital** | Equity | Credit | Member-subscribed capital stock certificates (₹100/unit). |
| `31002` | **Opening Balance Equity** | Equity | Credit | Offsetting equity account for opening balance migration. |
| `41001` | **Interest Income on Loans** | Revenue / Income | Credit | Interest recognized on member loan repayments. |
| `41002` | **Penalty & Late Fee Income** | Revenue / Income | Credit | Penalties levied on overdue loan installments. |
| `41003` | **Membership Fee Income** | Revenue / Income | Credit | Non-refundable registration fees from new members. |
| `51001` | **Interest Expense on Deposits**| Expense | Debit | Interest accrued or paid on savings, FD, RD, and MIS. |
| `51002` | **Bad Debt Write-Off Expense**| Expense | Debit | Recognized losses on non-performing or written-off loans. |

---

## 3. Double-Entry Invariant Proof

In [`src/schemas/journal-voucher.schema.js`](file:///c:/Users/windo/Documents/GitHub/banking/src/schemas/journal-voucher.schema.js), every Journal Voucher created manually or programmatically must satisfy the fundamental double-entry equation:

$$\sum_{i=1}^{n} \text{Debit}_i = \sum_{j=1}^{m} \text{Credit}_j$$

```javascript
// Verification logic in journal-voucher.schema.js
const totalDebits = entries.reduce((sum, e) => sum + (e.debit || 0), 0);
const totalCredits = entries.reduce((sum, e) => sum + (e.credit || 0), 0);
if (Math.abs(totalDebits - totalCredits) >= 0.01) {
  ctx.addIssue({
    code: z.ZodIssueCode.custom,
    message: `Voucher is unbalanced. Total Debits (₹${totalDebits}) must equal Total Credits (₹${totalCredits})`,
  });
}
```

Furthermore, in [`src/services/ClosingService.js`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/ClosingService.js), before a branch business day can be closed, the engine queries all active vouchers posted on that date and executes a pre-closing assertion:
$$\forall v \in \text{Vouchers}_{\text{Day}}, \quad |\text{Debits}(v) - \text{Credits}(v)| < 0.01$$
If any unbalanced voucher exists, day closing is strictly aborted.

---

## 4. Deep Analysis of Subledger Inconsistencies

While the General Ledger maintains mathematical debit/credit balance, the application exhibits **severe disconnects between GL postings and the underlying customer subledgers**.

### 4.1. Defect BUG-FIN-01: Loan Disbursement via `ACCOUNT_CREDIT` Leaves Member Savings Untouched
- **Location:** [`src/services/LoanAccountService.js` (lines 108–134)](file:///c:/Users/windo/Documents/GitHub/banking/src/services/LoanAccountService.js#L108-L134)
- **The Intended Workflow:** When a loan is disbursed directly to a member's savings account (`disbursementMode === 'ACCOUNT_CREDIT'`), the system must:
  1. Debit Loan Receivable (`12001`) by Principal.
  2. Credit Savings Deposit Liability (`21001`) by Principal.
  3. Credit the member's `SavingsAccount.currentBalance` and `availableBalance` by Principal.
  4. Create a `Transaction` entry (`SAVINGS_DEPOSIT` / `LOAN_DISBURSEMENT_CREDIT`) so it appears in the member's passbook.
- **The Implemented Reality:**
  ```javascript
  const disbursementMode = (validated.disbursementMode || '').toUpperCase();
  const payoutHead = disbursementMode === 'ACCOUNT_CREDIT'
    ? savingsLiabilityHead
    : (disbursementMode === 'CASH' ? cashHead : (bankHead || cashHead));

  if (loanReceivableHead && payoutHead) {
    await ledgerService.createVoucher({
      voucherType: disbursementMode === 'CASH' ? 'PAYMENT' : 'JOURNAL',
      branchId: application.branchId.toString(),
      narration: `Loan disbursement — ${loanNo}`,
      entries: [
        { accountHeadId: loanReceivableHead._id.toString(), debit: principal, credit: 0 },
        { accountHeadId: payoutHead._id.toString(), debit: 0, credit: principal },
      ],
    }, userId, session);
  }
  // Missing: Member SavingsAccount update and Transaction record!
  ```
- **Consequence:** The General Ledger shows ₹Principal credited to Savings Liabilities (`21001`), but the member's `SavingsAccount` document has ₹0 added! The member cannot withdraw the disbursed loan proceeds, and the savings subledger total $\sum \text{SavingsAccount.currentBalance}$ diverges from GL account `21001`.

---

### 4.2. Defect BUG-FIN-02: Loan EMI Repayment via `TRANSFER` Leaves Passbook Blind
- **Location:** [`src/services/LoanPaymentService.js` (lines 154–171)](file:///c:/Users/windo/Documents/GitHub/banking/src/services/LoanPaymentService.js#L154-L171)
- **The Intended Workflow:** When a member pays an EMI installment from their savings balance:
  1. Debit Savings Liability (`21001`), Credit Loan Receivable (`12001`) & Interest (`41001`).
  2. Decrement `SavingsAccount.currentBalance` and `availableBalance`.
  3. Insert a `Transaction` record into `transactions` table with `transactionType: 'SAVINGS_WITHDRAWAL'` / `LOAN_EMI_DEBIT`.
- **The Implemented Reality:**
  ```javascript
  if (isTransfer && validated.savingsAccountNo) {
    const SavingsAccount = mongoose.model('SavingsAccount');
    const savAcc = await SavingsAccount.findOne({ accountNo: validated.savingsAccountNo }).session(session);
    ...
    savAcc.currentBalance = Math.max(0, Math.round((savAcc.currentBalance - validated.amount) * 100) / 100);
    savAcc.availableBalance = Math.max(0, Math.round((savAcc.availableBalance - validated.amount) * 100) / 100);
    savAcc.updatedBy = userId;
    await savAcc.save({ session });
    // NO Transaction document is inserted for this savings account debit!
  }
  ```
- **Consequence:** The member's balance drops by the EMI amount, but when the member or teller prints the Savings Passbook or statement, **there is no transaction line explaining why the money was deducted**.

---

### 4.3. Defect BUG-FIN-03: Checker Rejection of Transfer-Funded Deposit Permanently Traps Savings Balance
- **Location:** [`src/services/TransactionService.js` (lines 349–357 vs 396–412)](file:///c:/Users/windo/Documents/GitHub/banking/src/services/TransactionService.js#L349-L357)
- **The Intended Workflow:** When a teller creates an RD, FD, MIS, or DDS deposit funded by savings transfer (`RD_DEPOSIT_TRANSFER`, etc.), line 72 puts a hold on the member's savings:
  $$\text{availableBalance} \leftarrow \text{availableBalance} - \text{amount}$$
  If the Checker rejects the transaction in the approval queue, the hold must be released:
  $$\text{availableBalance} \leftarrow \text{availableBalance} + \text{amount}$$
- **The Implemented Reality:**
  In `cancelTransaction` (maker cancels):
  ```javascript
  const isSavingsWithdrawal = transaction.transactionType === 'SAVINGS_WITHDRAWAL';
  const isSavingsFundedDeposit = isSavingsTransferDeposit(transaction);
  if (isSavingsWithdrawal || isSavingsFundedDeposit) {
    // Correctly restores availableBalance!
  }
  ```
  In `rejectTransaction` (checker rejects via approval queue):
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
  // BUG: isSavingsFundedDeposit is COMPLETELY OMITTED!
  ```
- **Consequence:** If a deposit transfer is rejected by the branch manager, the member's `availableBalance` remains permanently deducted while `currentBalance` remains unchanged. The member is prevented from withdrawing their own funds.

---

### 4.4. Defect BUG-FIN-04: Vault-to-Teller Transfer Double-Deducts from Teller
- **Location:** [`src/services/CashTransferService.js` (lines 47–51, 137–143)](file:///c:/Users/windo/Documents/GitHub/banking/src/services/CashTransferService.js#L47-L51)
- **The Intended Workflow:** When the head cashier disburses cash from the vault to a teller counter (`vault_to_teller`):
  1. Decrement Vault Balance by ₹Amount.
  2. Increment Teller Session Balance by ₹Amount.
- **The Implemented Reality:**
  On request:
  ```javascript
  // Erroneously validates that fromSession has sufficient balance!
  if (fromSession.systemBalance < validated.amount) {
    throw AppError.validation(`Insufficient teller balance...`);
  }
  ```
  On approval:
  ```javascript
  // Deduct from source session (even on vault_to_teller!)
  const fromSess = await cashSessionRepository.findById(transfer.fromSessionId);
  if (fromSess) {
    fromSess.systemBalance -= transfer.amount; // DEDUCTS FROM TELLER!
    await fromSess.save({ session: mongoSession });
  }

  // AND creates VAULT_OUT which deducts from vault!
  await vaultTransactionRepository.create({
    transactionType: 'VAULT_OUT',
    vaultBalanceAfter: currentVaultBalance - transfer.amount,
  });

  // Then credits toSession
  ```
- **Consequence:** A vault disbursement to a teller requires the teller to already have the money, deducts the money from the teller drawer, deducts the money from the vault, and credits the teller, resulting in an impossible cash loop and distorted cash balances.

---

### 4.5. Defect BUG-FIN-05: Brittle 60-Second Window in Loan Payment Reversal
- **Location:** [`src/services/ReversalService.js` (lines 287–295)](file:///c:/Users/windo/Documents/GitHub/banking/src/services/ReversalService.js#L287-L295)
- **The Implemented Code:**
  ```javascript
  const loanPayment = await LoanPayment.findOne({
    loanId: loan._id,
    isDeleted: false,
    createdAt: { $gte: new Date(transaction.approvedAt.getTime() - 60000) },
  })
    .sort('-createdAt')
    .session(session)
    .exec();
  ```
- **Consequence:** If an EMI transaction was created at 10:00 AM and approved at 10:05 AM (5 minutes later), `transaction.approvedAt - 60000` is 10:04 AM. The payment's `createdAt` (10:00 AM) is outside the 60-second window! `loanPayment` evaluates to `null`. The reversal completes at the GL level, but the loan outstanding principal and interest are **never restored**, permanently under-counting loan receivables on the asset ledger.

---

## 5. Loan Amortization Engines & Mathematical Verification

The platform supports two standard amortization methods implemented in [`src/services/LoanScheduleService.js`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/LoanScheduleService.js).

### 5.1. Flat Rate Method
In the flat interest method, interest is calculated on the initial principal for the full tenure:

$$I_{\text{total}} = \frac{P \times r \times \frac{N}{12}}{100}$$

$$\text{EMI} = \frac{P + I_{\text{total}}}{N}$$

$$\text{Principal Due per Month} = \frac{P}{N}, \quad \text{Interest Due per Month} = \frac{I_{\text{total}}}{N}$$

- **Code Verification:** Accurately implemented in `calculateFlatEMI`. Tested for edge cases with prime tenures ($N = 7, 11, 13$ months); terminal rounding balances accurately to ₹0.

### 5.2. Reducing Balance Method
In the reducing balance method, interest is computed monthly on the outstanding principal balance:

$$R_{\text{monthly}} = \frac{r_{\text{annual}}}{12 \times 100}$$

$$\text{EMI} = P \times \frac{R_{\text{monthly}} \cdot (1 + R_{\text{monthly}})^N}{(1 + R_{\text{monthly}})^N - 1}$$

For each installment $k \in [1, N]$:
$$I_k = \text{Balance}_{k-1} \times R_{\text{monthly}}$$
$$\text{Principal}_k = \text{EMI} - I_k$$
$$\text{Balance}_k = \text{Balance}_{k-1} - \text{Principal}_k$$

- **Terminal Adjustment Check (Installment $N$):**
  In installment $N$, floating-point inaccuracies could leave small residual balances ($\pm ₹0.05$). `LoanScheduleService.js` explicitly handles this at line 90:
  ```javascript
  if (i === tenureMonths) {
    principalDue = Math.round(balance * 100) / 100;
  }
  ```
  This ensures the closing loan balance reaches exactly $0.00$.

### 5.3. Loan Payment Waterfall Allocation
When an installment payment $A$ is collected, [`src/services/LoanPaymentService.js`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/LoanPaymentService.js) applies the statutory banking waterfall:
1. **Penalty First:**
   $$\text{Pay}_{\text{penalty}} = \min(A, \text{PenaltyDue})$$
   $$A \leftarrow A - \text{Pay}_{\text{penalty}}$$
2. **Interest Second:**
   $$\text{Pay}_{\text{interest}} = \min(A, \text{InterestDue})$$
   $$A \leftarrow A - \text{Pay}_{\text{interest}}$$
3. **Principal Third:**
   $$\text{Pay}_{\text{principal}} = \min(A, \text{PrincipalDue})$$
   $$A \leftarrow A - \text{Pay}_{\text{principal}}$$
This correctly prioritizes society revenue and prevents principal cannibalization on delinquent loans.

---

## 6. Savings Daily Product Interest Engine

The savings interest calculation in [`src/services/InterestService.js`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/InterestService.js) strictly mirrors the Reserve Bank of India (RBI) Daily Product Method:

$$\text{Daily Interest}_d = \frac{\text{Closing Balance}_d \times r_{\text{annual}}}{365}$$

$$\text{Total Accrued Interest} = \sum_{d=1}^{D} \text{Daily Interest}_d$$

The service reconstructs the opening balance before the accrual window from historical `Transaction` entries, replays all posted credits and debits day-by-day, and sums the daily products. When posted, it issues a `JournalVoucher`:
- **Debit:** Account Head `51001` (Interest Expense on Deposits)
- **Credit:** Account Head `21001` (Savings Deposit Liability)

---

## 7. Premature Deposit Closure & Penalty Recalculation

For term deposits (FD, RD, DDS, MIS) closed prior to maturity, [`src/services/DepositClosureService.js`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/DepositClosureService.js) recalculates interest earned using the penalized rate:

$$r_{\text{effective}} = \max(0, \, r_{\text{contract}} - r_{\text{penalty}})$$

For Fixed Deposits:
$$\text{Payout} = P \times \left(1 + \frac{r_{\text{effective}}}{f}\right)^{f \cdot \frac{M_{\text{elapsed}}}{12}}$$

For Monthly Income Schemes (MIS):
Because monthly interest was already credited to the member's savings account during the elapsed months, the premature closure logic correctly claws back the difference:

$$\text{Payout}_{\text{MIS}} = P + \text{Interest}_{\text{recalculated}} - \text{Interest}_{\text{already paid}}$$

$$\text{Payout}_{\text{MIS}} = P + \left(P \times \frac{r_{\text{effective}}}{12} \times M_{\text{elapsed}}\right) - \left(P \times \frac{r_{\text{contract}}}{12} \times M_{\text{elapsed}}\right)$$

This formula is verified to correctly debit the unearned interest from the principal payout.

