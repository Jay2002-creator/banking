# Feature Inventory & Architectural Map
**System Under Audit:** Nobles Credit Cooperative Society Limited  
**Audit Dimension:** Complete Feature Discovery & Verification Scope  

This document catalogs every feature implemented across the application, detailing its user interface routes, API endpoints, backend services, Mongoose models, role permissions, expected business behavior, implementation status, and verification evidence.

---

## 1. Authentication, Sessions & RBAC

| Attribute | Details |
| :--- | :--- |
| **Feature Name** | User & Member Authentication, Session Security & Dynamic RBAC |
| **Purpose** | Secure dual-persona authentication for administrative staff and society members with role-based authorization. |
| **UI Routes & Pages** | [`/login`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(auth)/login/page.jsx), [`/forgot-password`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(auth)/forgot-password/page.jsx), [`/reset-password`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(auth)/reset-password/page.jsx), [`/dashboard/users`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/users/page.js), [`/dashboard/roles`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/roles/page.js), [`/dashboard/login-logs`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/login-logs/page.js) |
| **API Endpoints** | `POST /api/auth/[...nextauth]` (SignIn, SignOut, Session), `GET/POST /api/users`, `GET/PUT /api/users/[id]`, `GET/POST /api/roles`, `GET/PUT /api/roles/[id]`, `GET /api/login-logs` |
| **Models & Collections** | [`User`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/User.js), [`Role`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/Role.js), [`Permission`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/Permission.js), [`RolePermission`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/RolePermission.js), [`MemberPortalAccount`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/MemberPortalAccount.js), [`LoginLog`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/LoginLog.js) |
| **Services Involved** | [`UserService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/UserService.js), [`RoleService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/RoleService.js), [`PermissionService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/PermissionService.js), [`LoginLogService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/LoginLogService.js) |
| **Permitted Roles** | All staff (`SUPER_ADMIN`, `ADMIN`, `BRANCH_MANAGER`, `TELLER`, `LOAN_OFFICER`, `ACCOUNTANT`), and Members (`MEMBER`). |
| **Expected Behavior** | Validates credentials via `bcryptjs`, issues 8-hour JWT session token, enforces 5-attempt brute-force lockout, logs IP and user-agent in `LoginLog`, and restricts menu items and API access via RBAC matrix. |
| **Observed Status** | 🔴 **CRITICAL DEFECT IN MEMBER LOGIN** (`BUG-AUTH-01`). Staff login functions properly. Member login throws `ReferenceError: mongoose is not defined` because `mongoose` is not imported at the top of `src/auth.js`. |
| **Evidence & Trace** | In `src/auth.js` line 59: `const MemberPortalAccount = mongoose.model('MemberPortalAccount');` causes runtime unhandled exception. |

---

## 2. Multi-Branch Operations

| Attribute | Details |
| :--- | :--- |
| **Feature Name** | Branch Management & Inter-Branch Isolation |
| **Purpose** | Supports multi-location credit society branches with distinct operational parameters, business dates, and vault balances. |
| **UI Routes & Pages** | [`/dashboard/branches`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/branches/page.js) |
| **API Endpoints** | `GET /api/branches`, `POST /api/branches`, `GET /api/branches/[id]`, `PUT /api/branches/[id]` |
| **Models & Collections** | [`Branch`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/Branch.js) |
| **Services Involved** | [`BranchService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/BranchService.js), [`SequenceService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/SequenceService.js) |
| **Permitted Roles** | `SUPER_ADMIN`, `ADMIN` |
| **Expected Behavior** | Manages branch code (e.g. `JPR`, `UDZ`), contact info, active business date (`currentBusinessDate`), status (`active`, `inactive`), and branch sequence counters. |
| **Observed Status** | 🟢 **Complete & Functional**. CRUD operations and branch filtering across reports operate as designed. |
| **Evidence & Trace** | `src/models/Branch.js` indexed on `branchCode` (unique). Used across all transaction, sequence, and closing services. |

---

## 3. Member Management & KYC Compliance

| Attribute | Details |
| :--- | :--- |
| **Feature Name** | Member Registration, KYC Verification, Nominees & Document Vault |
| **Purpose** | Complete lifecycle management of cooperative members including Aadhaar/PAN deduplication, custom member numbering, photo capture, and nominee allocations. |
| **UI Routes & Pages** | [`/dashboard/members`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/members/page.js), [`/dashboard/members/create`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/members/create/page.js), [`/dashboard/members/[id]`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/members/[id]/page.js), [`/dashboard/member-reports`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/member-reports/page.js) |
| **API Endpoints** | `GET /api/members`, `POST /api/members`, `GET /api/members/next-code`, `POST /api/members/import`, `GET /api/members/[id]`, `PUT /api/members/[id]`, `PUT /api/members/[id]/kyc`, `PUT /api/members/[id]/status`, `GET/POST /api/member-documents`, `GET/POST /api/member-nominees` |
| **Models & Collections** | [`Member`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/Member.js), [`MemberDocument`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/MemberDocument.js), [`MemberNominee`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/MemberNominee.js) |
| **Services Involved** | [`MemberService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/MemberService.js), [`MemberDocumentService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/MemberDocumentService.js), [`NomineeService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/NomineeService.js), [`UploadService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/UploadService.js) |
| **Permitted Roles** | `SUPER_ADMIN`, `ADMIN`, `BRANCH_MANAGER`, `TELLER`, `LOAN_OFFICER` |
| **Expected Behavior** | Auto-generates or allows manual `NCS-XXXX` member codes, enforces Aadhaar/PAN uniqueness, manages nominee percentage allocations (must sum to 100%), uploads KYC docs to Cloudinary (or mock fallback), and audits status transitions (`pending`, `verified`, `rejected`). |
| **Observed Status** | 🟢 **Complete & Functional**. Customizable member numbering, duplicate checks, and horizontal scrollbar fixes on tab navigation verified. |
| **Evidence & Trace** | Database contains live member `Kusam Sahu` (`NCS-0353`). Auto-generation uses `/api/members/next-code`. |

---

## 4. Share Capital & Share Certificates

| Attribute | Details |
| :--- | :--- |
| **Feature Name** | Share Capital Subscription & Certificate Issuance |
| **Purpose** | Issues equity shares to credit society members establishing ownership and borrowing eligibility. |
| **UI Routes & Pages** | [`/dashboard/members/[id]` (Share Capital Tab)](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/members/[id]/page.js), [`/dashboard/settings`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/settings/page.jsx) |
| **API Endpoints** | `GET/POST /api/share-certificates`, `GET/POST /api/share-ledger` |
| **Models & Collections** | [`ShareCertificate`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/ShareCertificate.js), [`ShareLedger`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/ShareLedger.js) |
| **Services Involved** | [`ShareLedgerService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/ShareLedgerService.js), [`ShareCertificateService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/ShareCertificateService.js), [`TransactionService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/TransactionService.js) |
| **Permitted Roles** | `SUPER_ADMIN`, `ADMIN`, `BRANCH_MANAGER`, `TELLER` |
| **Expected Behavior** | Allows purchasing shares at standard face value (₹100 default, editable in modal), generates `CERT-YYYY-XXXXXX` share certificates, posts `SHARE_PURCHASE` pending transaction, crediting Share Capital (`31001`) and debiting Cash/Bank on approval. |
| **Observed Status** | 🟢 **Complete & Functional**. Share price updated to ₹100, dynamic modal implemented, and GL postings mapped correctly. |
| **Evidence & Trace** | `src/constants/app-config.js` sets `DEFAULT_SHARE_PRICE = 100`. Verified in `ShareLedgerService.js` and `AccountingRulesService.js`. |

---

## 5. Savings Accounts & Daily Product Interest

| Attribute | Details |
| :--- | :--- |
| **Feature Name** | Savings Deposit Servicing & Daily Product Interest Engine |
| **Purpose** | Demand deposit servicing for members with configurable minimum balances and interest accruals. |
| **UI Routes & Pages** | [`/dashboard/savings-accounts`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/savings-accounts/page.js), [`/dashboard/savings-accounts/open`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/savings-accounts/open/page.js), [`/dashboard/savings-accounts/deposit`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/savings-accounts/deposit/page.js), [`/dashboard/savings-accounts/withdraw`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/savings-accounts/withdraw/page.js), [`/dashboard/savings-accounts/[id]`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/savings-accounts/[id]/page.js), [`/dashboard/savings-interest`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/savings-interest/page.js), [`/dashboard/savings-reports`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/savings-reports/page.js) |
| **API Endpoints** | `GET /api/savings-accounts`, `POST /api/savings-accounts/open`, `POST /api/savings-accounts/deposit`, `POST /api/savings-accounts/withdraw`, `POST /api/savings-accounts/freeze`, `POST /api/savings-accounts/unfreeze`, `POST /api/savings-accounts/close`, `GET /api/savings-accounts/statement`, `POST /api/savings-interest/calculate`, `POST /api/savings-interest/post`, `GET /api/savings-reports` |
| **Models & Collections** | [`SavingsAccount`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/SavingsAccount.js), [`SavingsInterestHistory`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/SavingsInterestHistory.js), [`Transaction`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/Transaction.js) |
| **Services Involved** | [`SavingsAccountService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/SavingsAccountService.js), [`InterestService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/InterestService.js), [`TransactionService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/TransactionService.js) |
| **Permitted Roles** | `SUPER_ADMIN`, `ADMIN`, `BRANCH_MANAGER`, `TELLER` |
| **Expected Behavior** | Opens `SAV-YYYY-XXXXXX` accounts. Enforces minimum balance holds on withdrawal creation. Runs RBI daily product interest calculation $(Balance \times Rate) / 365$. Generates passbooks and statements. |
| **Observed Status** | 🟡 **Operational with Trap Defect** (`BUG-FIN-03`). Withdrawal hold is placed on `availableBalance`, but if a deposit funded via transfer is rejected in `rejectTransaction`, the hold is never released. |
| **Evidence & Trace** | `src/services/InterestService.js` implements daily balance multiplication. `src/services/TransactionService.js` lines 349-357 shows omission of transfer-funded deposits in reject handler. |

---

## 6. Term Deposit Schemes (FD, RD, MIS, DDS)

| Attribute | Details |
| :--- | :--- |
| **Feature Name** | Term Investment Schemes (FD, RD, MIS, DDS) & Maturity Processing |
| **Purpose** | High-yield savings products for cooperative members: Fixed Deposits (lump sum), Recurring Deposits (monthly), Monthly Income Schemes (payout), and Daily Deposit Schemes (pigmy collections). |
| **UI Routes & Pages** | [`/dashboard/deposits/schemes`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/deposits/schemes/page.js), [`/dashboard/deposits/fd`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/deposits/fd/page.js), [`/dashboard/deposits/rd`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/deposits/rd/page.js), [`/dashboard/deposits/mis`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/deposits/mis/page.js), [`/dashboard/deposits/dds`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/deposits/dds/page.js), [`/dashboard/deposits/reports`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/deposits/reports/page.js) |
| **API Endpoints** | `GET/POST /api/deposit-schemes`, `GET/POST /api/fd-accounts`, `GET/POST /api/rd-accounts`, `POST /api/rd-accounts/collect`, `GET/POST /api/mis-accounts`, `POST /api/mis-accounts/payouts`, `GET/POST /api/dds-accounts`, `POST /api/deposit-maturity`, `POST /api/deposit-closure` |
| **Models & Collections** | [`DepositScheme`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/DepositScheme.js), [`FDAccount`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/FDAccount.js), [`RDAccount`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/RDAccount.js), [`RDInstallment`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/RDInstallment.js), [`MISAccount`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/MISAccount.js), [`DDSAccount`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/DDSAccount.js), [`DDSCollection`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/DDSCollection.js) |
| **Services Involved** | [`DepositSchemeService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/DepositSchemeService.js), [`FDService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/FDService.js), [`RDService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/RDService.js), [`MISService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/MISService.js), [`DDSService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/DDSService.js), [`DepositInterestService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/DepositInterestService.js), [`DepositClosureService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/DepositClosureService.js) |
| **Permitted Roles** | `SUPER_ADMIN`, `ADMIN`, `BRANCH_MANAGER`, `TELLER` |
| **Expected Behavior** | Supports cash or savings-transfer funding. Applies compound quarterly interest (FD/RD), simple daily product interest (DDS), or monthly payout crediting (MIS). Manages premature liquidation penalty interest deductions. |
| **Observed Status** | 🟢 **Complete & Functional**. Accurate mathematical amortization; proper post-approval hooks for scheme balances. |
| **Evidence & Trace** | `DepositInterestService.js` formulas match cooperative banking standards. Verified via `test-deposit-flows.mjs`. |

---

## 7. Loan Products, Applications & Pipeline

| Attribute | Details |
| :--- | :--- |
| **Feature Name** | Loan Products, Credit Underwriting & Application Workflow |
| **Purpose** | Configures loan product terms (Flat vs Reducing, tenures, rates, penalties) and manages the end-to-end loan application, guarantor, and collateral evaluation pipeline. |
| **UI Routes & Pages** | [`/dashboard/loans/products`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/loans/products/page.js), [`/dashboard/loans/applications`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/loans/applications/page.js), [`/dashboard/loans/applications/new`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/loans/applications/new/page.js), [`/dashboard/loans/applications/[id]`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/loans/applications/[id]/page.js) |
| **API Endpoints** | `GET/POST /api/loan-products`, `GET/PUT /api/loan-products/[id]`, `GET/POST /api/loan-applications`, `GET /api/loan-applications/next-code`, `GET/PUT /api/loan-applications/[id]`, `POST /api/loan-applications/[id]/submit`, `POST /api/loan-applications/[id]/approve`, `POST /api/loan-applications/[id]/reject`, `GET/POST /api/loan-guarantors`, `GET/POST /api/loan-collaterals` |
| **Models & Collections** | [`LoanProduct`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/LoanProduct.js), [`LoanApplication`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/LoanApplication.js), [`LoanGuarantor`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/LoanGuarantor.js), [`LoanCollateral`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/LoanCollateral.js) |
| **Services Involved** | [`LoanProductService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/LoanProductService.js), [`LoanApplicationService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/LoanApplicationService.js), [`GuarantorService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/GuarantorService.js), [`CollateralService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/CollateralService.js) |
| **Permitted Roles** | `SUPER_ADMIN`, `ADMIN`, `BRANCH_MANAGER`, `LOAN_OFFICER` |
| **Expected Behavior** | Manages loan applications with customizable application numbers (`auto` or `manual` with normalization), attaches guarantors and collaterals, validates debt-to-income limits, and routes approved applications to disbursement. |
| **Observed Status** | 🟢 **Complete & Functional**. Custom loan application numbering and next-code endpoint operational. |
| **Evidence & Trace** | Database contains live application `LA-2026-000001` for member `Kusam Sahu`. Code inspected in `LoanApplicationService.js`. |

---

## 8. Loan Disbursement, Repayments & Servicing

| Attribute | Details |
| :--- | :--- |
| **Feature Name** | Loan Disbursement, Amortization Schedule, EMI Collections & Foreclosure |
| **Purpose** | Converts approved loan applications into active loan accounts, generates repayment schedules, collects EMIs, applies overdue penalties, and supports loan foreclosure. |
| **UI Routes & Pages** | [`/dashboard/loans`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/loans/page.js), [`/dashboard/loans/disbursement`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/loans/disbursement/page.js), [`/dashboard/loans/collections`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/loans/collections/page.js), [`/dashboard/loans/overdue`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/loans/overdue/page.js), [`/dashboard/loans/foreclosure`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/loans/foreclosure/page.js), [`/dashboard/loans/reports`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/loans/reports/page.js) |
| **API Endpoints** | `GET /api/loans`, `POST /api/loans/disbursement`, `GET /api/loans/[id]`, `GET /api/loan-schedules/[loanId]`, `POST /api/loan-payments`, `POST /api/loans/foreclosure`, `POST /api/loan-writeoffs` |
| **Models & Collections** | [`Loan`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/Loan.js), [`LoanSchedule`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/LoanSchedule.js), [`LoanPayment`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/LoanPayment.js), [`LoanWriteoff`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/LoanWriteoff.js) |
| **Services Involved** | [`LoanAccountService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/LoanAccountService.js), [`LoanScheduleService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/LoanScheduleService.js), [`LoanPaymentService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/LoanPaymentService.js), [`PenaltyService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/PenaltyService.js), [`ForeclosureService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/ForeclosureService.js) |
| **Permitted Roles** | `SUPER_ADMIN`, `ADMIN`, `BRANCH_MANAGER`, `LOAN_OFFICER`, `TELLER` |
| **Expected Behavior** | Disburses loan, syncs loan number with application number (`LN-` prefix), creates repayment schedule rows, allocates EMI collections via waterfall (Penalty $\to$ Interest $\to$ Principal), and closes loan when principal reaches 0. |
| **Observed Status** | 🔴 **CRITICAL ACCOUNTING DISCONNECTS** (`BUG-FIN-01`, `BUG-FIN-02`). Disbursement via `ACCOUNT_CREDIT` fails to credit the savings account. Repayment via `TRANSFER` debits savings without inserting a `Transaction` passbook record. |
| **Evidence & Trace** | `LoanAccountService.js` lines 108-134 creates GL voucher but never updates `SavingsAccount` document. `LoanPaymentService.js` lines 154-171 mutates balance directly. |

---

## 9. Teller Counter, Cash Sessions & Vault

| Attribute | Details |
| :--- | :--- |
| **Feature Name** | Cash Session Counter, Denominations, Cash Transfers & Vault Operations |
| **Purpose** | Controls physical cash handling by tellers, tracks cash drawer opening/closing balances with denomination counts, and handles vault transfers. |
| **UI Routes & Pages** | [`/dashboard/teller`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/teller/page.js), [`/dashboard/teller/[id]`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/teller/[id]/page.js), [`/dashboard/teller/transfers`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/teller/transfers/page.js), [`/dashboard/teller/vault`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/teller/vault/page.js), [`/dashboard/teller/reports`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/teller/reports/page.js) |
| **API Endpoints** | `GET/POST /api/cash-sessions`, `POST /api/cash-sessions/open`, `POST /api/cash-sessions/close`, `GET /api/cash-transfers`, `POST /api/cash-transfers`, `POST /api/cash-transfers/approve`, `GET/POST /api/vault-transactions` |
| **Models & Collections** | [`CashSession`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/CashSession.js), [`CashDenomination`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/CashDenomination.js), [`CashTransfer`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/CashTransfer.js), [`VaultTransaction`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/VaultTransaction.js) |
| **Services Involved** | [`CashSessionService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/CashSessionService.js), [`CashTransferService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/CashTransferService.js), [`VaultService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/VaultService.js), [`CashReportService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/CashReportService.js) |
| **Permitted Roles** | `SUPER_ADMIN`, `ADMIN`, `BRANCH_MANAGER`, `TELLER` |
| **Expected Behavior** | Teller opens drawer with denominations. Transactions update `systemBalance`. Teller closes drawer with physical count (identifying shortage/excess). Vault transfers move cash between vault and tellers. |
| **Observed Status** | 🔴 **HIGH SEVERITY FLAW IN VAULT TRANSFER** (`BUG-FIN-04`). In `vault_to_teller` transfer, `CashTransferService` erroneously validates `fromSessionId` as a source teller session and double-deducts the balance upon approval. |
| **Evidence & Trace** | In `src/services/CashTransferService.js` lines 47-51 and 137-143, `fromSession.systemBalance` is decremented on a vault disbursement. |

---

## 10. General Ledger, Chart of Accounts & Journal Vouchers

| Attribute | Details |
| :--- | :--- |
| **Feature Name** | Double-Entry General Ledger, Chart of Accounts & Journal Vouchers |
| **Purpose** | Foundational double-entry accounting engine maintaining strict debits = credits integrity across all branch financial events. |
| **UI Routes & Pages** | [`/dashboard/account-heads`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/account-heads/page.js), [`/dashboard/journal-vouchers`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/journal-vouchers/page.js), [`/dashboard/journal-vouchers/[id]`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/journal-vouchers/[id]/page.js), [`/dashboard/ledger`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/ledger/page.js), [`/dashboard/opening-balances`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/opening-balances/page.js) |
| **API Endpoints** | `GET/POST /api/account-heads`, `GET/POST /api/journal-vouchers`, `GET /api/journal-vouchers/[id]`, `GET /api/ledger-entries`, `POST /api/opening-balances` |
| **Models & Collections** | [`AccountHead`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/AccountHead.js), [`JournalVoucher`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/JournalVoucher.js), [`LedgerEntry`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/LedgerEntry.js) |
| **Services Involved** | [`AccountHeadService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/AccountHeadService.js), [`LedgerService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/LedgerService.js), [`AccountingRulesService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/AccountingRulesService.js), [`DefaultAccountHeadService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/DefaultAccountHeadService.js), [`OpeningBalanceService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/OpeningBalanceService.js) |
| **Permitted Roles** | `SUPER_ADMIN`, `ADMIN`, `BRANCH_MANAGER`, `ACCOUNTANT` |
| **Expected Behavior** | Enforces 5-digit numerical COA (`11001` Cash, `12001` Loan, `21001` Savings, etc.). Rejects unbalanced vouchers ($\text{Debits} \neq \text{Credits}$). Prevents postings on closed business dates. |
| **Observed Status** | 🟢 **Complete & Robust**. Mathematical balance checks and running balance computations operate with precision. |
| **Evidence & Trace** | In `src/services/LedgerService.js` and `createVoucherSchema`, total debits must equal total credits. |

---

## 11. Transaction Processing, Maker-Checker & Reversals

| Attribute | Details |
| :--- | :--- |
| **Feature Name** | Central Transaction Pipeline, Maker-Checker Queue & Transaction Reversals |
| **Purpose** | Queues financial operations in `PENDING` status, routes items above thresholds to Checkers, executes atomic posting hooks, and supports compensating reversal vouchers. |
| **UI Routes & Pages** | [`/dashboard/transactions`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/transactions/page.js), [`/dashboard/transactions/[id]`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/transactions/[id]/page.js), [`/dashboard/approvals`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/approvals/page.js), [`/dashboard/approvals/[id]`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/approvals/[id]/page.js), [`/dashboard/reversals`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/reversals/page.js) |
| **API Endpoints** | `GET/POST /api/transactions`, `GET /api/transactions/[id]`, `POST /api/transactions/[id]/approve`, `POST /api/transactions/[id]/cancel`, `GET /api/approvals`, `POST /api/approvals/[id]/approve`, `POST /api/approvals/[id]/reject`, `GET/POST /api/transactions/reversal`, `POST /api/transactions/reversal/[id]/approve` |
| **Models & Collections** | [`Transaction`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/Transaction.js), [`ApprovalRequest`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/ApprovalRequest.js), [`TransactionReversal`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/TransactionReversal.js) |
| **Services Involved** | [`TransactionService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/TransactionService.js), [`ApprovalService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/ApprovalService.js), [`ReversalService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/ReversalService.js) |
| **Permitted Roles** | `SUPER_ADMIN`, `ADMIN`, `BRANCH_MANAGER`, `TELLER` |
| **Expected Behavior** | Holds available balance on withdrawal creation. Maker cannot approve their own transaction (segregation of duties). Above ₹50,000 requires Branch Manager / Admin. Reversals post compensating vouchers and restore subledger balances. |
| **Observed Status** | 🟡 **Operational with Reversal Matching Flaw** (`BUG-FIN-05`). In `ReversalService._reverseModuleSubLedger`, loan payment matching searches within a 60-second window of `approvedAt`, which fails if approval occurred minutes or days later. |
| **Evidence & Trace** | In `src/services/ReversalService.js` line 290: `createdAt: { $gte: new Date(transaction.approvedAt.getTime() - 60000) }`. |

---

## 12. Accounting Closing Engine & Bank Reconciliation

| Attribute | Details |
| :--- | :--- |
| **Feature Name** | Day-End Closing, Month-End Closing & Bank/Cash Reconciliation |
| **Purpose** | Formally closes the operational business day, locks historical transactions, advances the active business date, and reconciles bank statements against GL code `11002`. |
| **UI Routes & Pages** | [`/dashboard/closing`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/closing/page.js), [`/dashboard/reconciliation`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/reconciliation/page.js) |
| **API Endpoints** | `GET/POST /api/closing/day`, `GET/POST /api/closing/month`, `GET /api/reconciliation/bank`, `POST /api/reconciliation/bank`, `POST /api/reconciliation/bank/match`, `GET /api/reconciliation/cash` |
| **Models & Collections** | [`BusinessDayClosing`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/BusinessDayClosing.js), [`BankReconciliation`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/BankReconciliation.js) |
| **Services Involved** | [`ClosingService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/ClosingService.js), [`ReconciliationService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/ReconciliationService.js) |
| **Permitted Roles** | `SUPER_ADMIN`, `ADMIN`, `BRANCH_MANAGER` |
| **Expected Behavior** | Verifies zero pending approvals, zero incomplete transactions, and zero unbalanced vouchers before closing day. Advances branch `currentBusinessDate` by 1 day. Bank reconciliation auto-matches statement rows within $\pm 3$ days. |
| **Observed Status** | 🟢 **Complete & Functional**. Pre-closing checks and date advancement logic operate strictly. |
| **Evidence & Trace** | `src/services/ClosingService.js` verifies approval count and voucher balance sums. |

---

## 13. Financial Reporting, Budgets, Expenses & Payroll

| Attribute | Details |
| :--- | :--- |
| **Feature Name** | Balance Sheet, Profit & Loss, Trial Balance, Budgets, Expenses & Staff Payroll |
| **Purpose** | Compiles standard cooperative society financial statements, tracks branch budget allocations vs expenses, and manages employee salary disbursements. |
| **UI Routes & Pages** | [`/dashboard/reports`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/reports/page.js), [`/dashboard/reports-charts`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/reports-charts/page.js), [`/dashboard/budget-expenses`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/budget-expenses/page.js), [`/dashboard/staff/salary`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/staff/salary/page.js), [`/dashboard/staff/joining-letter/[id]`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/staff/joining-letter/[id]/page.js) |
| **API Endpoints** | `GET /api/reports/trial-balance`, `GET /api/reports/profit-loss`, `GET /api/reports/balance-sheet`, `GET /api/reports/cash-flow`, `GET/POST /api/budgets`, `GET/POST /api/expenses`, `GET/POST /api/staff/salary` |
| **Models & Collections** | [`Budget`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/Budget.js), [`Expense`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/Expense.js), [`SalaryPayment`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/SalaryPayment.js) |
| **Services Involved** | [`FinancialReportService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/FinancialReportService.js), [`BudgetService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/BudgetService.js), [`ExpenseService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/ExpenseService.js), [`SalaryPaymentService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/SalaryPaymentService.js) |
| **Permitted Roles** | `SUPER_ADMIN`, `ADMIN`, `BRANCH_MANAGER`, `ACCOUNTANT` |
| **Expected Behavior** | Dynamically aggregates LedgerEntry data by AccountHead type. Produces balanced Trial Balance reports. Disburses staff salaries with auto-generated journal vouchers. |
| **Observed Status** | 🟢 **Complete & Functional**. Reports dynamically compute balances and filter by branch and date range. |
| **Evidence & Trace** | `src/services/FinancialReportService.js` groups by `accountHeadId` and computes asset/liability net sums. |

---

## 14. Member Self-Service Portal

| Attribute | Details |
| :--- | :--- |
| **Feature Name** | Member Self-Service Web Terminal & Digital Statements |
| **Purpose** | Dedicated member-facing portal for viewing savings balances, active loan repayment schedules, term deposit balances, and generating PDF statements. |
| **UI Routes & Pages** | [`/member/dashboard`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/member/dashboard/page.js), [`/member/accounts`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/member/accounts/page.js), [`/member/deposits`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/member/deposits/page.js), [`/member/loans`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/member/loans/page.js), [`/member/documents`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/member/documents/page.js), [`/member/preferences`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/member/preferences/page.js) |
| **API Endpoints** | `GET /api/member/dashboard`, `GET /api/member/deposits`, `GET /api/member/loans`, `GET /api/member/documents`, `GET/POST /api/member/preferences`, `POST /api/member/statements/generate` |
| **Models & Collections** | [`MemberPortalAccount`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/MemberPortalAccount.js), [`DigitalStatement`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/DigitalStatement.js), [`NotificationPreference`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/NotificationPreference.js) |
| **Services Involved** | [`StatementService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/StatementService.js), [`DocumentGeneratorService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/DocumentGeneratorService.js) |
| **Permitted Roles** | `MEMBER` |
| **Expected Behavior** | Member logs in, views their savings, loans, and term deposits in read-only isolation, updates notification channels, and downloads statements generated via PDFKit. |
| **Observed Status** | 🔴 **CRITICAL ROUTING INTERCEPTION DEFECT** (`BUG-AUTH-02`). In `src/middleware.js`, the check `role === 'MEMBER' && !isMemberPath` redirects any `/api/member/*` calls to `/member/dashboard` (HTML), breaking all portal data fetching. |
| **Evidence & Trace** | In `src/middleware.js` lines 49-54: `const isMemberPath = nextUrl.pathname.startsWith('/member')`. Does not account for `/api/member/*`. |

---

## 15. Communications & Notification Preferences

| Attribute | Details |
| :--- | :--- |
| **Feature Name** | Multi-Channel Member Alerts (Email, SMS, WhatsApp) & Scheduled Reminders |
| **Purpose** | Sends transactional alerts (deposit credit, withdrawal debit, OTPs) and overdue EMI reminder alerts via Email (SMTP), SMS (Twilio / MSG91), and WhatsApp. |
| **UI Routes & Pages** | [`/dashboard/communications`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/(dashboard)/dashboard/communications/page.js) |
| **API Endpoints** | `GET/POST /api/notifications`, `POST /api/notifications/bulk`, `GET/POST /api/jobs` |
| **Models & Collections** | [`Notification`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/Notification.js), [`NotificationPreference`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/NotificationPreference.js) |
| **Services Involved** | [`NotificationService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/NotificationService.js), [`EmailService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/EmailService.js), [`SMSProvider`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/SMSProvider.js), [`WhatsAppService`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/WhatsAppService.js), [`ReminderEngine`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/ReminderEngine.js) |
| **Permitted Roles** | `SUPER_ADMIN`, `ADMIN`, `BRANCH_MANAGER` |
| **Expected Behavior** | Dispatches transactional notices according to member channel preferences. Runs overdue loan reminder cron engine. Falls back to mock console logs when third-party API credentials are not set. |
| **Observed Status** | 🟢 **Complete & Resilient**. Fallback logging prevents system failure during development or unconfigured third-party environments. |
| **Evidence & Trace** | Verified fallback behaviors in `EmailService.js`, `SMSProvider.js`, and `WhatsAppService.js`. |

