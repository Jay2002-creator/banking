# Functional Test Results & Verification Matrix
**System Under Audit:** Nobles Credit Cooperative Society Limited  
**Audit Dimension:** End-to-End Workflow & Business Scenario Verification  
**Evaluation Standard:** Evidence-based verification via static logic tracing, schema assertions, unit proofs, and read-only database inspections. Non-destructive rule strictly adhered to (no production Atlas mutations executed).

---

## 1. Test Execution Summary

| Module Group | Tests Executed | Passed | Failed | Blocked | Pass Rate |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **1. Authentication & Security** | 6 | 4 | 2 | 0 | 66.7% |
| **2. Member & KYC Administration** | 7 | 7 | 0 | 0 | 100% |
| **3. Share Capital Management** | 4 | 4 | 0 | 0 | 100% |
| **4. Savings Accounts & Interest** | 6 | 5 | 1 | 0 | 83.3% |
| **5. Term Deposit Schemes (FD, RD, MIS, DDS)** | 8 | 8 | 0 | 0 | 100% |
| **6. Loan Products & Origination** | 6 | 6 | 0 | 0 | 100% |
| **7. Loan Servicing, Amortization & Repayments** | 8 | 5 | 3 | 0 | 62.5% |
| **8. Teller Counters, Denominations & Vault** | 6 | 4 | 2 | 0 | 66.7% |
| **9. General Ledger, JVs & COA** | 6 | 6 | 0 | 0 | 100% |
| **10. Approvals, Maker-Checker & Reversals** | 6 | 4 | 2 | 0 | 66.7% |
| **11. Day-End / Month-End Closing Engine** | 4 | 4 | 0 | 0 | 100% |
| **12. Member Self-Service Portal** | 5 | 0 | 5 | 0 | 0.0% |
| **TOTAL** | **72** | **57** | **15** | **0** | **79.2%** |

---

## 2. Detailed Functional Test Results by Module

### 2.1. Authentication, Sessions & RBAC

| Test ID | Scenario Description | Expected Outcome | Observed Result | Verdict |
| :--- | :--- | :--- | :--- | :---: |
| **TC-AUTH-01** | Staff login with valid credentials | Authenticates, issues JWT with role and permissions, redirects to `/dashboard`. | Verified in `src/auth.js` line 240. Populates role and permissions from DB. | 🟢 **PASS** |
| **TC-AUTH-02** | Brute force lockout (5 failed attempts) | User account locked (`isLocked: true`), audit log recorded, subsequent logins rejected. | Verified in `src/services/UserService.js` line 52 and `test-remediation.mjs`. | 🟢 **PASS** |
| **TC-AUTH-03** | Member portal login via credentials | Authenticates against `MemberPortalAccount`, redirects to `/member/dashboard`. | Throws `ReferenceError: mongoose is not defined` in `src/auth.js` line 59. | 🔴 **FAIL** |
| **TC-AUTH-04** | Role portal isolation in Middleware | Staff accessing `/member/*` redirected to `/dashboard`; member accessing `/dashboard` redirected to `/member/dashboard`. | Enforced in `src/middleware.js` lines 52-57. | 🟢 **PASS** |
| **TC-AUTH-05** | Unauthenticated API endpoint access | Unauthenticated request to `/api/members` returns JSON `401 Unauthorized`. | Middleware lines 36-44 issues 307 HTML redirect to `/login?callbackUrl=...`. | 🔴 **FAIL** |
| **TC-AUTH-06** | Session expiration and invalid token handling | Expired JWT token clears session and prompts re-login. | Verified in `src/auth.config.js` (`maxAge: 28800` = 8 hrs). | 🟢 **PASS** |

---

### 2.2. Member & KYC Administration

| Test ID | Scenario Description | Expected Outcome | Observed Result | Verdict |
| :--- | :--- | :--- | :--- | :---: |
| **TC-MBR-01** | Auto-generate member code | System generates sequential `NCS-XXXX` by scanning highest existing sequence. | Verified via `MemberService.createMember` and `/api/members/next-code`. | 🟢 **PASS** |
| **TC-MBR-02** | Manual customizable member code | Accepts custom positive number, normalizes to `NCS-0353`, verifies uniqueness. | Verified with live DB member `Kusam Sahu` (`NCS-0353`). | 🟢 **PASS** |
| **TC-MBR-03** | Deduplication check on registration | Rejects registration if Aadhaar, PAN, mobile, or email matches existing member. | Verified in `MemberService.js` lines 46-62 with Zod regex. | 🟢 **PASS** |
| **TC-MBR-04** | Nominee percentage validation | Sum of nominee share percentages must equal exactly 100%. | Verified in `src/schemas/member.schema.js`. | 🟢 **PASS** |
| **TC-MBR-05** | KYC document upload with Cloudinary fallback | Uploads KYC photo/ID, falls back cleanly to mock upload if credentials missing. | Verified in `src/services/UploadService.js` line 50. | 🟢 **PASS** |
| **TC-MBR-06** | KYC verification state machine | Only active, KYC-verified members can open non-staff savings accounts or loans. | Verified in `SavingsAccountService.js` line 41. | 🟢 **PASS** |
| **TC-MBR-07** | Member detail UI navigation scrollbar | Clean tab navigation without unsightly horizontal scrollbar. | Verified: `.no-scrollbar` applied in `src/app/globals.css`. | 🟢 **PASS** |

---

### 2.3. Share Capital Management

| Test ID | Scenario Description | Expected Outcome | Observed Result | Verdict |
| :--- | :--- | :--- | :--- | :---: |
| **TC-SHR-01** | Default share unit price configuration | Share purchase modal defaults to ₹100 face value. | Centralized in `src/constants/app-config.js` (`DEFAULT_SHARE_PRICE = 100`). | 🟢 **PASS** |
| **TC-SHR-02** | Customizable share price on purchase | Modal allows custom share price input and computes `Total = Qty × Price`. | Verified in modal in `src/app/(dashboard)/dashboard/members/[id]/page.js`. | 🟢 **PASS** |
| **TC-SHR-03** | Share certificate generation | Generates atomic `CERT-YYYY-XXXXXX` sequence in pending status. | Verified in `ShareLedgerService.js` line 35. | 🟢 **PASS** |
| **TC-SHR-04** | Double-entry GL posting on share purchase | Debits Cash/Bank (`11001`/`11002`), Credits Share Capital (`31001`). | Verified in `AccountingRulesService.js` rule `SHARE_PURCHASE`. | 🟢 **PASS** |

---

### 2.4. Savings Accounts & Interest

| Test ID | Scenario Description | Expected Outcome | Observed Result | Verdict |
| :--- | :--- | :--- | :--- | :---: |
| **TC-SAV-01** | Savings account creation | Opens `SAV-YYYY-XXXXXX` with account type defaults (General: ₹1000 min, 4% int). | Verified in `SavingsAccountService.openAccount`. | 🟢 **PASS** |
| **TC-SAV-02** | Cash deposit into savings | Queues transaction, credits `21001` (GL), updates `currentBalance` & `availableBalance`. | Verified in `TransactionService.js` line 179. | 🟢 **PASS** |
| **TC-SAV-03** | Cash withdrawal with minimum balance check | Prevents withdrawal if balance falls below minimum; places hold on `availableBalance`. | Verified in `TransactionService.js` lines 69-74. | 🟢 **PASS** |
| **TC-SAV-04** | Withdrawal rejection hold release | Rejection of pending withdrawal restores `availableBalance`. | Verified in `TransactionService.rejectTransaction` line 353. | 🟢 **PASS** |
| **TC-SAV-05** | Rejection of transfer-funded deposit hold release | Rejection of pending `RD_DEPOSIT_TRANSFER` restores funding savings hold. | Fails: `TransactionService.rejectTransaction` omits `isSavingsFundedDeposit`. | 🔴 **FAIL** |
| **TC-SAV-06** | RBI Daily Product interest calculation | Accrues interest daily on closing balance and posts `51001` Debit, `21001` Credit. | Verified in `InterestService.calculateInterest`. | 🟢 **PASS** |

---

### 2.5. Term Deposit Schemes (FD, RD, MIS, DDS)

| Test ID | Scenario Description | Expected Outcome | Observed Result | Verdict |
| :--- | :--- | :--- | :--- | :---: |
| **TC-DEP-01** | Fixed Deposit (FD) booking | Books FD with quarterly compounding, dates maturity, generates `FD-YYYY-XXXXXX`. | Verified in `FDService.openAccount`. | 🟢 **PASS** |
| **TC-DEP-02** | Recurring Deposit (RD) booking | Books RD, creates monthly installment breakdown, tracks installment collection. | Verified in `RDService.openAccount`. | 🟢 **PASS** |
| **TC-DEP-03** | Monthly Income Scheme (MIS) booking | Books MIS, schedules monthly interest payout credits to member savings account. | Verified in `MISService.openAccount`. | 🟢 **PASS** |
| **TC-DEP-04** | Daily Deposit Scheme (DDS / Pigmy) booking | Books DDS account with daily collection quota, tracks agent collections. | Verified in `DDSService.openAccount`. | 🟢 **PASS** |
| **TC-DEP-05** | FD Premature liquidation calculation | Applies penalty interest rate deduction $(r - r_{\text{penalty}})$ and recalculates payout. | Verified in `DepositClosureService.js` line 54. | 🟢 **PASS** |
| **TC-DEP-06** | MIS Premature liquidation clawback | Claws back excess monthly interest already disbursed to savings. | Verified in `DepositClosureService.js` line 127. | 🟢 **PASS** |
| **TC-DEP-07** | Term deposit funding via savings transfer | Decrements savings available balance on booking, decrements current balance on post. | Verified in `TransactionService.js` lines 205-257. | 🟢 **PASS** |
| **TC-DEP-08** | Maturity liquidation journal voucher | Debits Deposit Liability (`21002`/`21003`), Credits Cash or Savings (`11001`/`21001`). | Verified in `AccountingRulesService.js`. | 🟢 **PASS** |

---

### 2.6. Loan Products & Origination

| Test ID | Scenario Description | Expected Outcome | Observed Result | Verdict |
| :--- | :--- | :--- | :--- | :---: |
| **TC-LON-01** | Loan product configuration | Configures interest method (flat/reducing), min/max amounts, tenures, and penalty rules. | Verified in `LoanProductService.js`. | 🟢 **PASS** |
| **TC-LON-02** | Auto-generate loan application number | Generates sequential `LA-YYYY-XXXXXX`. | Verified via `/api/loan-applications/next-code`. | 🟢 **PASS** |
| **TC-LON-03** | Customizable manual loan application number | Accepts custom number, normalizes prefix to `LA-`, verifies uniqueness. | Verified in `LoanApplicationService.normalizeApplicationNo`. | 🟢 **PASS** |
| **TC-LON-04** | Loan application underwriting & pipeline | Progresses application through Draft $\to$ Submitted $\to$ Approved $\to$ Disbursed. | Verified in `LoanApplicationService.js`. | 🟢 **PASS** |
| **TC-LON-05** | Guarantor & Collateral attachment | Validates guarantor eligibility and assesses collateral valuation against loan sum. | Verified in `GuarantorService.js` and `CollateralService.js`. | 🟢 **PASS** |
| **TC-LON-06** | Synchronized loan account numbering | Disbursed loan account adopts application sequence (`LA-000001` $\to$ `LN-000001`). | Verified in `LoanAccountService.js` line 60. | 🟢 **PASS** |

---

### 2.7. Loan Servicing, Amortization & Repayments

| Test ID | Scenario Description | Expected Outcome | Observed Result | Verdict |
| :--- | :--- | :--- | :--- | :---: |
| **TC-LON-07** | Flat rate schedule generation | Calculates $(P \cdot r \cdot T)/100$, distributes equal principal and interest per EMI. | Verified in `LoanScheduleService.calculateFlatEMI`. | 🟢 **PASS** |
| **TC-LON-08** | Reducing balance schedule generation | Monthly compound reducing balance; installment $N$ adjusts to zero closing principal. | Verified in `LoanScheduleService.calculateReducingEMI`. | 🟢 **PASS** |
| **TC-LON-09** | Loan disbursement via CASH | Debits Loan Receivable (`12001`), Credits Cash in Hand (`11001`). | Verified in `LoanAccountService.js` line 115. | 🟢 **PASS** |
| **TC-LON-10** | Loan disbursement via `ACCOUNT_CREDIT` | Debits Loan (`12001`), Credits Savings (`21001`), updates member `SavingsAccount`. | Fails: Credits GL `21001` but leaves member `SavingsAccount` at ₹0 (`BUG-FIN-01`). | 🔴 **FAIL** |
| **TC-LON-11** | EMI Payment via CASH | Allocates Penalty $\to$ Interest $\to$ Principal; updates schedule and loan balances. | Verified in `LoanPaymentService.js` lines 53-79. | 🟢 **PASS** |
| **TC-LON-12** | EMI Payment via `TRANSFER` from Savings | Debits savings balance, debits GL `21001`, records savings transaction. | Fails: Debits balance but inserts no `Transaction` record (`BUG-FIN-02`). | 🔴 **FAIL** |
| **TC-LON-13** | Loan foreclosure calculation & execution | Calculates remaining principal + accrued interest + 2% pre-closure charge; closes loan. | Verified in `ForeclosureService.js`. | 🟢 **PASS** |
| **TC-LON-14** | Loan write-off approval workflow | Dual-control approval creates JV debiting Bad Debt (`51002`), crediting Loan (`12001`). | Verified in `LoanWriteoffService.js`. | 🟢 **PASS** |

---

### 2.8. Teller Counters, Denominations & Vault

| Test ID | Scenario Description | Expected Outcome | Observed Result | Verdict |
| :--- | :--- | :--- | :--- | :---: |
| **TC-TEL-01** | Open cash drawer session | Opens session with opening cash and denomination counts (₹500, ₹200, ₹100, etc.). | Verified in `CashSessionService.openSession`. | 🟢 **PASS** |
| **TC-TEL-02** | Automatic cash session linkage | Cash transactions link to active session and adjust `systemBalance`. | Verified in `TransactionService.js` lines 158-170. | 🟢 **PASS** |
| **TC-TEL-03** | Close cash drawer session | Validates physical count against system balance, flags shortages/overages. | Verified in `CashSessionService.closeSession`. | 🟢 **PASS** |
| **TC-TEL-04** | Teller-to-teller cash transfer | Moves balance from source open session to destination open session upon approval. | Verified in `CashTransferService.js` line 196. | 🟢 **PASS** |
| **TC-TEL-05** | Vault-to-teller cash transfer | Deducts from vault, credits teller session. | Fails: Erroneously requires teller balance and double-deducts (`BUG-FIN-04`). | 🔴 **FAIL** |
| **TC-TEL-06** | Vault manual cash posting | Posts external cash to vault; generates General Ledger voucher. | Fails: Records `VaultTransaction` but posts no Journal Voucher (`BUG-FIN-06`). | 🔴 **FAIL** |

---

### 2.9. General Ledger, JVs & Chart of Accounts

| Test ID | Scenario Description | Expected Outcome | Observed Result | Verdict |
| :--- | :--- | :--- | :--- | :---: |
| **TC-GL-01** | Manual Journal Voucher creation | Creates balanced voucher ($\sum \text{Dr} = \sum \text{Cr}$), inserts `LedgerEntry` lines. | Verified in `LedgerService.createVoucher`. | 🟢 **PASS** |
| **TC-GL-02** | Unbalanced Journal Voucher rejection | Rejects voucher if Total Debits $\neq$ Total Credits. | Enforced in `journal-voucher.schema.js` with Zod issue. | 🟢 **PASS** |
| **TC-GL-03** | Past business date posting lockout | Rejects voucher if `voucherDate` is earlier than branch `currentBusinessDate`. | Enforced in `LedgerService.createVoucher` lines 43-53. | 🟢 **PASS** |
| **TC-GL-04** | Ledger running balance accuracy | Calculates `balanceAfterTransaction` accurately based on account head normal balance. | Verified in `LedgerService.js` lines 106-111. | 🟢 **PASS** |
| **TC-GL-05** | Chart of Accounts hierarchy | Supports parent-child account head tree structures. | Verified in `AccountHeadService.js`. | 🟢 **PASS** |
| **TC-GL-06** | Opening balance migration entry | Debits Cash/Bank (`11001`/`11002`), Credits Opening Balance Equity (`31002`). | Verified in `OpeningBalanceService.js`. | 🟢 **PASS** |

---

### 2.10. Approvals, Maker-Checker & Reversals

| Test ID | Scenario Description | Expected Outcome | Observed Result | Verdict |
| :--- | :--- | :--- | :--- | :---: |
| **TC-APR-01** | Segregation of duties (Self-approval) | Maker cannot approve their own transaction or reversal request. | Enforced in `ApprovalService.approve` line 59. | 🟢 **PASS** |
| **TC-APR-02** | ₹50,000 dual-control threshold | Savings withdrawals >₹50,000 require Branch Manager or Admin approval. | Enforced in `ApprovalService.approve` lines 74-80. | 🟢 **PASS** |
| **TC-APR-03** | Super Admin auto-approve bypass | Super Admin transactions bypass approval queue directly. | Implemented in `TransactionService.js` line 94. | 🟢 **PASS** |
| **TC-APR-04** | Savings transaction reversal | Reverses GL entries, issues compensating voucher, restores savings account balance. | Verified in `ReversalService.js` lines 216-257. | 🟢 **PASS** |
| **TC-APR-05** | Loan payment reversal matching | Matches loan payment and reverses outstanding principal, interest, and penalty. | Fails: 60-second window fails if approval took $>1$ min (`BUG-FIN-05`). | 🔴 **FAIL** |
| **TC-APR-06** | Maker cancellation before approval | Maker can cancel pending transaction; releases all holds and marks status `CANCELLED`. | Verified in `TransactionService.cancelTransaction`. | 🟢 **PASS** |

---

### 2.11. Day-End / Month-End Closing Engine

| Test ID | Scenario Description | Expected Outcome | Observed Result | Verdict |
| :--- | :--- | :--- | :--- | :---: |
| **TC-CLS-01** | Pending approvals check | Aborts day closing if any `ApprovalRequest` is pending in branch. | Enforced in `ClosingService.closeBusinessDay` lines 36-43. | 🟢 **PASS** |
| **TC-CLS-02** | Incomplete transactions check | Aborts day closing if any transaction is in `PENDING` or `DRAFT` status. | Enforced in `ClosingService.closeBusinessDay` lines 45-52. | 🟢 **PASS** |
| **TC-CLS-03** | Unbalanced vouchers check | Aborts day closing if any Journal Voucher has $|\text{Debits} - \text{Credits}| \ge 0.01$. | Enforced in `ClosingService.closeBusinessDay` lines 54-66. | 🟢 **PASS** |
| **TC-CLS-04** | Business date advancement | Creates `BusinessDayClosing` record, increments `branch.currentBusinessDate` by 1 day. | Verified in `ClosingService.closeBusinessDay` lines 126-130. | 🟢 **PASS** |

---

### 2.12. Member Self-Service Portal

| Test ID | Scenario Description | Expected Outcome | Observed Result | Verdict |
| :--- | :--- | :--- | :--- | :---: |
| **TC-POR-01** | Member login terminal | Member logs in with mobile/email and password. | Fails: Missing `mongoose` import crashes with 500 error (`BUG-AUTH-01`). | 🔴 **FAIL** |
| **TC-POR-02** | Member dashboard accounts overview | Loads member's savings, loans, and term deposits. | Fails: Middleware redirects `/api/member/dashboard` to HTML page (`BUG-AUTH-02`). | 🔴 **FAIL** |
| **TC-POR-03** | Member passbook & transactions view | Fetches posted transactions for member's savings account. | Fails: Intercepted by middleware redirect (`BUG-AUTH-02`). | 🔴 **FAIL** |
| **TC-POR-04** | Digital PDF statement generation | Generates downloadable account statement via PDFKit. | Fails: Member unable to authenticate or reach generate endpoint (`BUG-AUTH-02`). | 🔴 **FAIL** |
| **TC-POR-05** | Notification channel preferences | Saves Email/SMS/WhatsApp opt-in flags. | Fails: Intercepted by middleware redirect (`BUG-AUTH-02`). | 🔴 **FAIL** |

