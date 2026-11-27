# Security, Authorization & OWASP Top 10 Audit
**System Under Audit:** Nobles Credit Cooperative Society Limited  
**Audit Standard:** OWASP Top 10 (2021/2025) & Banking Cybersecurity Standards  

---

## 1. Executive Security Evaluation

| OWASP Vulnerability Category | Risk Rating | Status | Summary Finding |
| :--- | :---: | :---: | :--- |
| **A01: Broken Access Control** | 🔴 **HIGH** | Vulnerable | Middleware misroutes `/api/member/*` to `/member/dashboard` (HTML); Super Admin bypass enables maker to self-approve transactions. IDOR protection within member endpoints is properly implemented. |
| **A02: Cryptographic Failures** | 🟡 **MODERATE** | Partially Compliant | Passwords hashed using bcrypt (10 rounds). Lacks HTTP Strict Transport Security (HSTS) headers. |
| **A03: Injection** | 🟡 **MODERATE** | Partially Compliant | Zod validation shields against SQL/NoSQL injection; unescaped user search queries in MongoDB `$regex` introduce ReDoS risks. |
| **A04: Insecure Design** | 🔴 **HIGH** | Vulnerable | Trap defect in transaction rejection locks customer funds; vault transfer double-deducts teller drawer balance. |
| **A05: Security Misconfiguration** | 🔴 **HIGH** | Vulnerable | `next.config.mjs` is empty `{}`; lacks CSP, X-Frame-Options, X-Content-Type-Options. Unauthenticated API calls return HTML redirects. |
| **A06: Vulnerable & Outdated Components** | 🟡 **MODERATE** | Monitored | Running `next-auth: 5.0.0-beta.31` (pre-release) and Turbopack dev tooling in a banking core environment. |
| **A07: Identification & Auth Failures** | 🔴 **HIGH** | Vulnerable | Missing `mongoose` import in `src/auth.js` crashes member login. Brute-force protection (5 attempts lock) is effective for staff. |
| **A08: Software & Data Integrity Failures** | 🟢 **LOW** | Compliant | Graceful fallback mechanisms for third-party notification APIs (SMTP, Twilio, MSG91, Cloudinary). |
| **A09: Security Logging & Monitoring** | 🟢 **LOW** | Compliant | Dedicated `AuditLog` and `LoginLog` collections record operational and authentication events with IP addresses. |
| **A10: Server-Side Request Forgery (SSRF)** | 🟢 **LOW** | Compliant | No open proxy or unvalidated outbound URL fetching endpoints exposed to end-users. |

---

## 2. Deep Dive: Access Control & Authorization (A01)

### 2.1. Member Portal API Routing Bug (`BUG-AUTH-02`)
- **Location:** [`src/middleware.js` (lines 48–58)](file:///c:/Users/windo/Documents/GitHub/banking/src/middleware.js#L48-L58)
- **Vulnerability:**
  ```javascript
  if (isLoggedIn) {
    const role = req.auth?.user?.roleCode;
    const isMemberPath = nextUrl.pathname.startsWith('/member');
    
    if (role === 'MEMBER' && !isMemberPath) {
      return NextResponse.redirect(new URL('/member/dashboard', nextUrl));
    }
    if (role !== 'MEMBER' && isMemberPath) {
      return NextResponse.redirect(new URL('/dashboard', nextUrl));
    }
  }
  ```
- **Security & Functional Impact:** When an authenticated member terminal calls `/api/member/dashboard`, `/api/member/loans`, or `/api/member/deposits`, `nextUrl.pathname` starts with `/api`. It evaluates `isMemberPath` as `false`. The middleware intercepts the API call and redirects to the HTML page `/member/dashboard`. This breaks all data retrieval for members.
- **Remediation:** Update `isMemberPath`:
  ```javascript
  const isMemberPath = nextUrl.pathname.startsWith('/member') || nextUrl.pathname.startsWith('/api/member');
  ```

### 2.2. Super Admin Maker-Checker Privilege Escalation
- **Location:** [`src/services/TransactionService.js` (lines 89–96)](file:///c:/Users/windo/Documents/GitHub/banking/src/services/TransactionService.js#L89-L96)
- **Vulnerability:**
  ```javascript
  const User = mongoose.model('User');
  const creator = await User.findById(userId).populate('roleId').session(session);
  const isSuperAdmin = creator?.roleId?.code === 'SUPER_ADMIN';

  if (isSuperAdmin) {
    // Direct auto-posting bypass for Super Admin
    await this.approveTransaction(transaction._id, userId, session);
  }
  ```
- **Security Impact:** In `ApprovalService.approve`, self-approval is explicitly prohibited (`Maker cannot act as Checker`). However, in `TransactionService`, if a Super Admin creates a transaction, the approval workflow is **completely bypassed** and the transaction is immediately posted. A compromised Super Admin account can create and post fraudulent transactions of arbitrary value without four-eyes verification.
- **Remediation:** Remove direct auto-posting bypass for Super Admin on financial transactions above ₹50,000; require a second administrator or board approver.

### 2.3. Horizontal Privilege Escalation (IDOR) Assessment
- We audited member portal endpoints for Insecure Direct Object References:
  - [`/api/member/loans`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/api/member/loans/route.js): Enforces `Loan.findOne({ _id: loanId, memberId: session.user.id })`.
  - [`/api/member/statements/generate`](file:///c:/Users/windo/Documents/GitHub/banking/src/app/api/member/statements/generate/route.js): Verifies ownership `acc.memberId.toString() === memberId` before streaming statements.
- **Verdict:** **IDOR defenses are well-implemented across member routes.**

---

## 3. Cryptography & Credentials Handling (A02)

### 3.1. Password Hashing
- User passwords in [`src/services/UserService.js`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/UserService.js) are hashed using `bcryptjs` with salt rounds 10:
  ```javascript
  const salt = await bcrypt.genSalt(10);
  validatedData.password = await bcrypt.hash(validatedData.password, salt);
  ```
- No plaintext passwords are persisted or printed in application logs.
- Password change events update `passwordChangedAt` on the `User` model.

### 3.2. Secret Key Management
- NextAuth secret uses `process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET`.
- Database credentials and API tokens (Cloudinary, Twilio, MSG91) are loaded via environment variables and never logged or exposed in client bundles.

---

## 4. Injection & ReDoS Risks (A03)

### 4.1. Unescaped Regular Expressions in Search APIs
- **Location:** [`src/app/api/members/route.js` (lines 41–50)](file:///c:/Users/windo/Documents/GitHub/banking/src/app/api/members/route.js#L41-L50)
- **Vulnerability:**
  ```javascript
  if (search) {
    filter.$or = [
      { memberNo: { $regex: search, $options: 'i' } },
      { fullName: { $regex: search, $options: 'i' } },
      { mobile: { $regex: search, $options: 'i' } },
      ...
    ];
  }
  ```
- **Risk:** The `search` string query parameter is passed directly into MongoDB `$regex` without escaping special regex meta-characters (`.*`, `.+`, `(a+)+$`). A malicious client sending an evil regex pattern can trigger catastrophic backtracking, locking the Node.js event loop and causing a Regular Expression Denial of Service (ReDoS).
- **Remediation:** Apply regex escaping:
  ```javascript
  const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  ```

---

## 5. Security Misconfiguration (A05)

### 5.1. Missing HTTP Security Headers
- **Location:** [`next.config.mjs`](file:///c:/Users/windo/Documents/GitHub/banking/next.config.mjs)
- **Vulnerability:** `next.config.mjs` contains `const nextConfig = {};` with zero security headers configured.
- **Threat Exposure:**
  1. **Clickjacking:** Missing `X-Frame-Options: DENY` allows malicious actors to embed the banking portal in transparent iframes.
  2. **MIME-Type Sniffing:** Missing `X-Content-Type-Options: nosniff`.
  3. **Insecure Transport:** Missing `Strict-Transport-Security: max-age=31536000; includeSubDomains`.
  4. **Cross-Site Scripting (XSS):** Missing `Content-Security-Policy`.
- **Remediation:** Inject standard HTTP headers in `next.config.mjs`:
  ```javascript
  /** @type {import('next').NextConfig} */
  const nextConfig = {
    async headers() {
      return [
        {
          source: '/(.*)',
          headers: [
            { key: 'X-Frame-Options', value: 'DENY' },
            { key: 'X-Content-Type-Options', value: 'nosniff' },
            { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
            { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
            { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
          ],
        },
      ];
    },
  };
  export default nextConfig;
  ```

### 5.2. HTML Redirect on Unauthenticated API Calls (`BUG-SEC-01`)
- **Location:** [`src/middleware.js` (lines 36–45)](file:///c:/Users/windo/Documents/GitHub/banking/src/middleware.js#L36-L45)
- **Vulnerability:** When an unauthenticated client requests an API route (`/api/loans`, `/api/members`), the middleware redirects to `/login` with an HTTP 307 and HTML body.
- **Standard Requirement:** APIs must return JSON `401 Unauthorized` (`{ "success": false, "error": "Unauthorized" }`), allowing programmatic clients to handle auth termination predictably.

---

## 6. Identification & Authentication Failures (A07)

### 6.1. Defect BUG-AUTH-01: Missing Mongoose Import Crashes Member Login
- **Location:** [`src/auth.js` (lines 58–60)](file:///c:/Users/windo/Documents/GitHub/banking/src/auth.js#L58-L60)
- **The Defect:**
  ```javascript
  let memberAccount = null;
  if (!user) {
    const MemberPortalAccount = mongoose.model('MemberPortalAccount');
    const Member = mongoose.model('Member');
  ```
- **Error:** `mongoose` is never imported at the top of `src/auth.js`.
- **Result:** Calling `mongoose.model()` triggers an immediate `ReferenceError: mongoose is not defined`, crashing all member login requests with an uncaught 500 error.
- **Remediation:** Add `import mongoose from 'mongoose';` at line 5 of `src/auth.js`.

### 6.2. Brute Force Protection Verification
- [`src/services/UserService.js`](file:///c:/Users/windo/Documents/GitHub/banking/src/services/UserService.js) and [`src/auth.js`](file:///c:/Users/windo/Documents/GitHub/banking/src/auth.js) increment `failedLoginAttempts`.
- Upon reaching 5 failed attempts, the account is locked (`isLocked: true`), a security warning is logged, and subsequent login attempts are rejected with `"Account has been locked after too many failed attempts. Contact your administrator."`.
- **Verdict:** **Passed verification for staff accounts.**

