# Requirements Traceability & Test Coverage Matrix
**System Under Audit:** Nobles Credit Cooperative Society Limited  
**Audit Dimension:** Requirements-to-Code Traceability, Test Execution Coverage & Defect Association  

This matrix maps core cooperative banking business requirements to their underlying source code implementation, the verification methodology employed during the audit, the verified compliance status, and any associated defect tickets.

---

## 1. Traceability Matrix

| Req # | Business Requirement | Primary Code Modules | Verification Method | Status | Linked Defect |
| :---: | :--- | :--- | :--- | :---: | :---: |
| **BR-01** | Employee authentication with bcrypt & role assignment | `src/auth.js`, `UserService.js`, `User.js` | Static code trace + DB query | 🟢 **PASS** | — |
| **BR-02** | Brute force defense: lock user after 5 failed attempts | `UserService.js`, `User.js`, `LoginLog.js` | Logic analysis + schema check | 🟢 **PASS** | — |
| **BR-03** | Member self-service portal credential login | `src/auth.js`, `MemberPortalAccount.js` | Static analysis (missing import) | 🔴 **FAIL** | `BUG-AUTH-01` |
| **BR-04** | Role portal isolation in Middleware (Staff vs Member) | `src/middleware.js` | Static routing analysis | 🔴 **FAIL** | `BUG-AUTH-02` |
| **BR-05** | API unauthenticated access returns 401 JSON | `src/middleware.js`, `api-response.js` | Route trace (307 HTML redirect) | 🔴 **FAIL** | `BUG-SEC-01` |
| **BR-06** | Multi-branch tenant isolation & sequence counters | `Branch.js`, `SequenceService.js` | Code trace + schema validation | 🟢 **PASS** | — |
| **BR-07** | Member registration with Aadhaar/PAN deduplication | `MemberService.js`, `member.schema.js` | Code inspection & regex check | 🟢 **PASS** | — |
| **BR-08** | Customizable member code generation (`NCS-XXXX`) | `MemberService.js`, `/api/members/next-code` | Verified against live DB member | 🟢 **PASS** | — |
| **BR-09** | Member nominee allocation must sum to 100% | `NomineeService.js`, `member.schema.js` | Zod schema assertion | 🟢 **PASS** | — |
| **BR-10** | KYC document storage with mock fallback | `UploadService.js`, `MemberDocument.js` | Fallback code analysis | 🟢 **PASS** | — |
| **BR-11** | Share capital unit price default ₹100 & editable | `app-config.js`, `ShareLedgerService.js` | UI modal code & schema trace | 🟢 **PASS** | — |
| **BR-12** | Share certificate generation with unique sequence | `ShareCertificateService.js`, `ShareCertificate.js` | Sequence logic inspection | 🟢 **PASS** | — |
| **BR-13** | Share purchase posts GL credit to Share Capital (31001) | `AccountingRulesService.js`, `LedgerService.js` | Accounting rule verification | 🟢 **PASS** | — |
| **BR-14** | Savings account creation with min-balance rules | `SavingsAccountService.js`, `SavingsAccount.js` | Business rule inspection | 🟢 **PASS** | — |
| **BR-15** | Savings cash deposit credits 21001 and updates balance | `TransactionService.js`, `LedgerService.js` | Transaction lifecycle trace | 🟢 **PASS** | — |
| **BR-16** | Savings withdrawal places hold on availableBalance | `TransactionService.js`, `SavingsAccount.js` | Balance calculation verification | 🟢 **PASS** | — |
| **BR-17** | Withdrawal cancellation restores available balance | `TransactionService.cancelTransaction` | Code trace of balance hold | 🟢 **PASS** | — |
| **BR-18** | Rejection of transfer-funded deposit restores hold | `TransactionService.rejectTransaction` | Missing check in reject handler | 🔴 **FAIL** | `BUG-FIN-03` |
| **BR-19** | RBI Daily Product interest calculation on savings | `InterestService.js`, `SavingsInterestHistory.js` | Mathematical formula audit | 🟢 **PASS** | — |
| **BR-20** | Fixed Deposit (FD) quarterly compounding engine | `FDService.js`, `DepositInterestService.js` | Mathematical formula audit | 🟢 **PASS** | — |
| **BR-21** | Recurring Deposit (RD) monthly installments | `RDService.js`, `RDInstallment.js` | Schedule generation trace | 🟢 **PASS** | — |
| **BR-22** | Monthly Income Scheme (MIS) monthly payouts | `MISService.js`, `TransactionService.js` | Payout hook code trace | 🟢 **PASS** | — |
| **BR-23** | Daily Deposit Scheme (DDS / Pigmy) collections | `DDSService.js`, `DDSCollection.js` | Collection workflow trace | 🟢 **PASS** | — |
| **BR-24** | Premature deposit closure interest recalculation | `DepositClosureService.js`, `DepositScheme.js` | Penalized rate clawback check | 🟢 **PASS** | — |
| **BR-25** | Loan product terms (Flat vs Reducing) | `LoanProductService.js`, `LoanProduct.js` | Schema & calculation analysis | 🟢 **PASS** | — |
| **BR-26** | Customizable loan application numbering (`LA-XXXX`) | `LoanApplicationService.js`, `loan.schema.js` | Verified against live DB record | 🟢 **PASS** | — |
| **BR-27** | Loan application underwriting & approval pipeline | `LoanApplicationService.js`, `LoanApplication.js` | State machine inspection | 🟢 **PASS** | — |
| **BR-28** | Flat rate amortization schedule generation | `LoanScheduleService.js`, `LoanSchedule.js` | Mathematical formula audit | 🟢 **PASS** | — |
| **BR-29** | Reducing balance amortization with terminal rounding | `LoanScheduleService.js`, `LoanSchedule.js` | Terminal installment logic check | 🟢 **PASS** | — |
| **BR-30** | Loan disbursement via CASH | `LoanAccountService.js`, `LedgerService.js` | Double-entry voucher check | 🟢 **PASS** | — |
| **BR-31** | Loan disbursement via ACCOUNT_CREDIT updates savings | `LoanAccountService.js`, `SavingsAccount.js` | Missing savings balance update | 🔴 **FAIL** | `BUG-FIN-01` |
| **BR-32** | Loan repayment waterfall (Penalty $\to$ Interest $\to$ Principal) | `LoanPaymentService.js`, `LoanSchedule.js` | Waterfall algorithm trace | 🟢 **PASS** | — |
| **BR-33** | Loan EMI payment via TRANSFER records transaction | `LoanPaymentService.js`, `Transaction.js` | Missing Transaction document | 🔴 **FAIL** | `BUG-FIN-02` |
| **BR-34** | Loan foreclosure calculation & settlement | `ForeclosureService.js`, `Loan.js` | 2% charge + principal check | 🟢 **PASS** | — |
| **BR-35** | Bad debt write-off approval & GL recognition | `LoanWriteoffService.js`, `LedgerService.js` | Dual-control JV check | 🟢 **PASS** | — |
| **BR-36** | Teller drawer opening with denomination counts | `CashSessionService.js`, `CashDenomination.js` | Denomination breakdown check | 🟢 **PASS** | — |
| **BR-37** | Teller transactions adjust systemBalance | `TransactionService.js`, `CashSession.js` | Session balance update trace | 🟢 **PASS** | — |
| **BR-38** | Teller drawer closing physical variance calculation | `CashSessionService.js`, `CashSession.js` | Shortage/Overage logic check | 🟢 **PASS** | — |
| **BR-39** | Teller-to-teller cash transfer workflow | `CashTransferService.js`, `CashTransfer.js` | Approval & balance trace | 🟢 **PASS** | — |
| **BR-40** | Vault-to-teller transfer adjusts vault & teller | `CashTransferService.js`, `VaultTransaction.js` | Double deduction in teller drawer | 🔴 **FAIL** | `BUG-FIN-04` |
| **BR-41** | Vault manual transactions post GL voucher | `VaultService.js`, `LedgerService.js` | Missing GL Journal Voucher | 🔴 **FAIL** | `BUG-FIN-06` |
| **BR-42** | Double-entry invariant ($\sum \text{Dr} = \sum \text{Cr}$) | `journal-voucher.schema.js`, `LedgerService.js` | Zod schema constraint check | 🟢 **PASS** | — |
| **BR-43** | Past business date posting lockout | `LedgerService.js`, `Branch.js` | `currentBusinessDate` lock check | 🟢 **PASS** | — |
| **BR-44** | Running balance calculation per account head | `LedgerService.js`, `LedgerEntry.js` | Normal balance formula trace | 🟢 **PASS** | — |
| **BR-45** | Maker-Checker dual control (self-approval blocked) | `ApprovalService.js`, `ApprovalRequest.js` | Segregation of duties trace | 🟢 **PASS** | — |
| **BR-46** | ₹50,000 threshold requires Manager/Admin | `ApprovalService.js`, `Transaction.js` | Threshold role check trace | 🟢 **PASS** | — |
| **BR-47** | Super Admin auto-approve bypass | `TransactionService.js` | Single-user auto-posting trace | 🟡 **WARN** | `BUG-SEC-03` |
| **BR-48** | Compensating transaction reversal for savings | `ReversalService.js`, `TransactionReversal.js` | Reversal voucher & subledger | 🟢 **PASS** | — |
| **BR-49** | Compensating transaction reversal for loan EMI | `ReversalService.js`, `LoanPayment.js` | Brittle 60s window causes failure | 🔴 **FAIL** | `BUG-FIN-05` |
| **BR-50** | Day-End closing requires zero pending approvals | `ClosingService.js`, `ApprovalRequest.js` | Pre-closing query assertion | 🟢 **PASS** | — |
| **BR-51** | Day-End closing requires zero incomplete transactions | `ClosingService.js`, `Transaction.js` | Pre-closing status assertion | 🟢 **PASS** | — |
| **BR-52** | Day-End closing advances business date by 1 day | `ClosingService.js`, `Branch.js` | Date incrementation logic | 🟢 **PASS** | — |
| **BR-53** | Bank reconciliation auto-matching within $\pm 3$ days | `ReconciliationService.js`, `LedgerEntry.js` | Date-range matching heuristic | 🟢 **PASS** | — |
| **BR-54** | Trial balance dynamic balance calculation | `FinancialReportService.js`, `LedgerEntry.js` | Ledger aggregation logic | 🟢 **PASS** | — |
| **BR-55** | Member portal passbook & digital statement download | `StatementService.js`, `DigitalStatement.js` | Blocked by auth/middleware bugs | 🔴 **FAIL** | `BUG-AUTH-02` |

---

## 2. Coverage Metrics Summary

- **Total Business Requirements Analyzed:** 55
- **Verified Compliant Requirements (PASS):** 44 ($80.0\%$)
- **Identified Defective Requirements (FAIL):** 10 ($18.2\%$)
- **Architectural Policy Warnings (WARN):** 1 ($1.8\%$)
- **Automated Regression Target:** All 10 failed requirements have corresponding test cases in `audit/03_FUNCTIONAL_TEST_RESULTS.md` and concrete diffs in `audit/09_REMEDIATION_PLAN.md`.

