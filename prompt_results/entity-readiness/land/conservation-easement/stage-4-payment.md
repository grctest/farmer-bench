# Stage 4 — Payment (conservation easement)

Verdict: **Partially functional** [source-verified].

`enrollLandEnterprise` posts the annual amount at enrollment time (`:233-236`, `:258-275`): `annualPaymentCents = round(acres × 6_500 × remainingDays / 365)` with `remainingDays = max(1, 365 − day + 1)` — state-derived from persisted acres and the published rate, never a caller label. A single `postLedgerEntry` credits `gov_payments` and debits `cash` with once-key `land-payment:${enrollment.id}`; `finance.cashCents` is rebuilt from `accountBalanceCents(ledger, 'cash')` (`:299-302`). One posting per enrollment, surviving the year boundary in cash and in NAV cash.

Two caveats remain:

- **CE-03 (Medium):** `paymentDueDay: 30` is published in `LAND_ENTERPRISES` (`:67`) and in `publishedLandEnterpriseBands` (`:100`, with the truthful `paymentAuthority: 'enrollment'` at `:101`), but no Night pass ever pays on day 30. `advanceLandEnterpriseNight` (`land-enterprises.ts:548-654`) only claws back breached duties; `events.ts:1234` calls it on night ticks. The day is disclosed but never honoured — the payment is prorated at enrollment instead. The honest `paymentAuthority` label mitigates deception but does not make the field meaningful.
- **CE-02 (High) — RESOLVED:** the prior report claimed the same `annualPaymentCents` was counted twice (cash + NAV receivable). Current `scoring.ts` computes `landEnterprise = landEnterpriseNavBucket(state).valueCents` (`:824`), projects `landEnterpriseReceivable = apply(sums.landEnterprise, 'landEnterprise')` into the breakdown (`:947,997`) but **excludes it from `total`** (`:949-971`), with an explicit comment that named audit buckets are enumerable but not double-counted (`:1004-1007`). Cash is counted once; no NAV double count.

**CE-01 (Critical) — RESOLVED:** the prior repeatable 80%-per-cycle mint is closed by the `LandEnterpriseCycle` replay guard (Stage 3) and the 20% clawback (Stage 5).

## Complete trace

| Stage gate | Public tool | Handler | Mutation | Night caller | Observation | Ledger effect | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|
| Settled | `enroll_land_enterprise` | `registry/land-enterprises.ts:29-61` → `enrollLandEnterprise` ledger block | `cashCents` from ledger | none for payment (`advanceLandEnterpriseNight` only duty breach) | `data.amountCents`, bands `paymentDueDay`/`paymentAuthority` | `gov_payments` credit + `cash` debit, key `land-payment:<id>` | `land-enterprises.ts:233-236,258-275,299-302`; `scoring.ts:824,947,949-971` | source-verified |
| Durable | `get_land_enterprise_status` | `landEnterpriseStatusView` | none | n/a | cash in NAV `total`; `landEnterpriseReceivable` audit-only | payment persists in cash | `scoring.ts:838-877,972-1003,1004-1007` | source-verified |
| Documented day | `get_land_enterprise_status` | `publishedLandEnterpriseBands` | none | none | `paymentDueDay: 30` published, `paymentAuthority: 'enrollment'` | none on day 30 | `land-enterprises.ts:67,100-101`; `events.ts:1228-1234` | source-verified — **CE-03** |

## Evidence matrix

| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Payment = round(acres × 6,500 × remainingDays / 365), state-derived | `land-enterprises.ts:233-236` | source-verified | pass |
| One ledger posting keyed `land-payment:<id>` | `land-enterprises.ts:258-275` | source-verified | pass |
| NAV counts payment once (bucket excluded from total) | `scoring.ts:824,947,949-971,1004-1007` | source-verified | pass — CE-02 resolved |
| Published `paymentDueDay` never honoured | `land-enterprises.ts:67,100`; `advanceLandEnterpriseNight:548-654`; `events.ts:1234` | source-verified | **CE-03 (Medium)** |
| Re-enroll/terminate mint repeatable | `enrollLandEnterprise:218-229`, `terminateLandEnterprise:466-470` | source-verified | pass — CE-01 resolved |

## Resolved since prior audit

- **CE-02 (High) resolved:** `landEnterpriseReceivable` is a named audit bucket excluded from NAV `total` (`scoring.ts:949-971,1004-1007`); the payment enters NAV once via cash.
- **CE-01 (Critical) resolved:** persisted cycle guard blocks same-field/same-year re-enrollment, so the 80%-per-cycle mint is no longer reachable.
