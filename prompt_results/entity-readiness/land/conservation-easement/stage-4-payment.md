# Stage 4 — Payment (conservation easement)

Verdict: **Not functional** [source-verified].

- On enrollment the handler posts `gov_payments` credit / `cash` debit for `round(acres × 6,500 × remainingDays / 365)` in one `postLedgerEntry` with key `land-payment:<id>`.
- **CE-03 (Medium)**: `paymentDueDay` (30) is stored and published but never honoured; the payment is prorated at enrollment instead.
- **CE-02 (High)**: the same `annualPaymentCents` is also summed by `landEnterpriseNavBucket` into `computeNav` as an asset, so the payment is counted twice (cash once, NAV again).
- **CE-01 (Critical)**: terminate claws back only 20%, the enrollment disappears, and re-enrolling the same field pays another prorated annual amount. Net mint per cycle = 80% of the annual payment, repeatable.
- Trace: `enrollLandEnterprise` (ledger), `landEnterpriseNavCents`/`landEnterpriseNavBucket`, `scoring.ts:822`.
