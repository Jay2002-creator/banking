# Database Architecture, Schemas & API Audit
**System Under Audit:** Nobles Credit Cooperative Society Limited  
**Data Tier:** MongoDB Atlas with Mongoose 9.6.3 ODM  
**API Layer:** Next.js 15.5 App Router API Handlers  

---

## 1. Database Model & Schema Architecture

The application defines **53 Mongoose schemas** in `src/models/`, structured around enterprise repository and service layers.

### 1.1. The Base Schema Plugin (`base.schema.js`)
All primary domain schemas apply [`baseSchemaPlugin`](file:///c:/Users/windo/Documents/GitHub/banking/src/models/base.schema.js), standardizing:
- `createdBy` and `updatedBy` (audit tracking strings / ObjectIds).
- `isDeleted` (boolean flag for soft deletion).
- Automatic `timestamps` (`createdAt`, `updatedAt`).
- Pre-find query middleware (`find`, `findOne`, `countDocuments`, `updateMany`) that automatically injects `{ isDeleted: false }` into query filters unless explicitly requested otherwise.

#### Schema Conflict Observation
`baseSchemaPlugin` adds a generic `status: { type: String, default: 'ACTIVE' }`. However, several models define custom status enumerations (e.g. `Transaction` with `['PENDING', 'POSTED', 'CANCELLED', 'REVERSED']`, `LoanApplication` with `['draft', 'submitted', 'approved', 'rejected']`). In Mongoose, re-declaring the field in the specific model overrides the plugin default, but developers must ensure plugin registration occurs **after** custom field definitions to prevent enum collisions.

---

## 2. Indexing Strategy & Performance Bottlenecks

### 2.1. Current Index Coverage
The repository establishes single-field indexes across operational keys:
- `User`: `email` (unique), `username` (unique), `employeeCode` (unique), `mobile`, `branchId`.
- `Member`: `memberNo` (unique), `mobile`, `aadhaarNumber`, `panNumber`, `branchId`.
- `Transaction`: `transactionNo` (unique), `branchId`, `memberId`, `accountId`, `status`, `sessionId`.
- `LedgerEntry`: `voucherId`, `accountHeadId`, `entryDate`, `branchId`.
- `Branch`: `branchCode` (unique).

### 2.2. Missing Critical Compound Indexes
Our query pattern audit identified three high-volume aggregation queries lacking necessary compound indexes:

#### 1. General Ledger Multi-Key Aggregations (`LedgerEntry`)
- **Queries:** Trial Balance (`FinancialReportService.getTrialBalance`), Day Closing (`ClosingService.closeBusinessDay`), and General Ledger (`LedgerService.getLedgerEntries`).
- **Filter Pattern:**
  ```javascript
  { branchId: ObjectId, accountHeadId: { $in: [...] }, entryDate: { $gte: ..., $lte: ... } }
  ```
- **Finding:** Currently indexed individually on `branchId`, `accountHeadId`, and `entryDate`. MongoDB must perform index intersection or full collection scans on large datasets.
- **Recommended Compound Index:**
  ```javascript
  LedgerEntrySchema.index({ branchId: 1, accountHeadId: 1, entryDate: 1 });
  ```

#### 2. Savings Daily Product Accruals (`Transaction`)
- **Query:** `InterestService.calculateInterest` scans all posted transactions for an account:
  ```javascript
  { accountId: account.accountNo, status: 'POSTED', approvedAt: { $gte: start, $lte: end } }
  ```
- **Finding:** Missing compound index on `{ accountId: 1, status: 1, approvedAt: 1 }`.
- **Recommended Compound Index:**
  ```javascript
  TransactionSchema.index({ accountId: 1, status: 1, approvedAt: 1 });
  ```

#### 3. Loan Schedule Waterfall Allocations (`LoanSchedule`)
- **Query:** `LoanPaymentService.recordPayment` queries pending installments in sequence:
  ```javascript
  { loanId: loan._id, paymentStatus: { $in: ['pending', 'partial', 'overdue'] }, isDeleted: false }
  ```
- **Recommended Compound Index:**
  ```javascript
  LoanScheduleSchema.index({ loanId: 1, paymentStatus: 1, installmentNo: 1 });
  ```

---

## 3. Relational Integrity & Orphaned Records Risk

Unlike relational databases (PostgreSQL/MySQL), MongoDB does not enforce foreign key referential integrity at the database engine level.

### 3.1. Soft-Delete Cascade Analysis
- When a `Member` is soft-deleted (`member.softDelete(userId)`), the application sets `member.isDeleted = true`.
- **Finding:** The system **does not cascade soft-deletion** to the member's child documents:
  - Active `SavingsAccount` documents remain `isDeleted: false`.
  - Active `Loan` documents remain `isDeleted: false`.
  - Active `MemberDocument` and `MemberNominee` records remain active.
- **Risk:** If a member is soft-deleted, their savings accounts and loans still appear in branch-level reports and financial totals, creating orphaned subledger entities.
- **Remediation:** Introduce a cascade hook in `MemberService.deleteMember` that asserts all loans are closed and savings balance is zero before permitting member deletion, and cascades soft-delete flags across child accounts.

---

## 4. Transaction Atomicity & MongoDB ACID Sessions

### 4.1. ACID Session Conformance
All mission-critical financial mutations strictly implement MongoDB multi-document transactions:
1. [`LoanAccountService.disburseLoan`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/LoanAccountService.js#L24-L152): Uses `session.startTransaction()`, rolls back on failure.
2. [`LoanPaymentService.recordPayment`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/LoanPaymentService.js#L26-L195): Uses transaction session across schedule updates, receipt generation, and GL voucher creation.
3. [`ReversalService.approveReversal`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/ReversalService.js#L26-L92): Atomic session across compensating transaction, reverse voucher, and subledger restoration.
4. [`ClosingService.closeBusinessDay`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/ClosingService.js#L19-L150): Atomic session across date advancement and closing record generation.

### 4.2. Session Passing Anti-Pattern
- In several helper methods, Mongoose models are queried using `findOne()` without appending `.session(session)`.
- If an uncommitted read occurs outside the transaction session, it reads stale data or misses dirty reads within the active transaction scope.
- **Remediation:** Ensure all model queries inside transaction blocks consistently receive `{ session }`.

---

## 5. API Architecture & REST Design Review

### 5.1. Standard Response Envelope
The API enforces standard JSON envelopes via [`src/utils/api-response.js`](file:///c:/Users/windo/Documents/GitHub/banking/src/utils/api-response.js):

```json
// Success Response
{
  "success": true,
  "data": { ... },
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 45,
    "totalPages": 5
  }
}

// Error Response
{
  "success": false,
  "error": {
    "message": "Insufficient available balance",
    "code": "VALIDATION_ERROR",
    "details": null
  }
}
```

### 5.2. Zod Schema Validation Pipeline
Incoming request bodies are validated against strict Zod schemas located in `src/schemas/`:
- `member.schema.js`: Validates mobile (10 digits), Aadhaar (12 digits), PAN format (`[A-Z]{5}[0-9]{4}[A-Z]{1}`), nominee percentage sum ($= 100\%$).
- `loan.schema.js`: Validates principal amounts, tenures, interest types (`flat` | `reducing`), manual application numbers.
- `cash.schema.js`: Validates denominations, opening/closing balances.
- `journal-voucher.schema.js`: Validates that sum of debits equals sum of credits.

---

## 6. Mongoose Connection Management

### 6.1. DNS SRV Failover Architecture
In [`src/lib/mongodb.js`](file:///c:/Users/windo/Documents/GitHub/banking/src/lib/mongodb.js), the database connection implements resilient multi-tier connectivity:
1. Explicitly sets reliable public DNS resolvers (`8.8.8.8`, `1.1.1.1`) to prevent local ISP / mobile hotspot DNS SRV timeout failures.
2. Catches all SRV-related exceptions (`EBADRESP`, `ETIMEOUT`, `ENOTFOUND`, `querySrv` syscall failures).
3. Automatically falls back to standard direct seed list `MONGODB_DIRECT_URI` when SRV lookup fails.

### 6.2. `bufferCommands = false` Race Condition
- `BaseRepository.js` has `bufferCommands: false` configured on Mongoose.
- If a route handler issues a query before `await dbConnect()` completes, Mongoose immediately throws `MongooseError: Cannot call ... before initial connection is complete`.
- **Verdict:** All route handlers in `src/app/api/` properly execute `await dbConnect()` before repository invocation, preventing unbuffered query crashes.

