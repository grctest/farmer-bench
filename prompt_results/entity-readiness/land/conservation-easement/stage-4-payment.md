# Stage 4 — Payment

**Question:** does the annual amount post once on the documented day from persisted acres and rate, never a caller label, and is it counted once in NAV?

**Stage verdict: Partial.** The amount is derived from acres × the published rate, posts once under a keyed idempotent entry, and is counted once in NAV `total`. But the published `paymentDueDay` (day 30) is never honoured: the payment is prorated and credited immediately at enrollment (CE-03).

## Complete trace

| Element | Current implementation | Evidence class |
|---|---|---|
| Public tool | `enroll_land_enterprise` (the only tool that posts the payment) | source-verified (`src/farmbench/tools/registry/land-enterprises.ts:21-74`) |
| Rate authority | `LAND_ENTERPRISES.conservation_easement.annualPaymentCentsPerAcre = 6_500`; no caller-supplied amount is read | source-verified (`src/farmbench/engine/land-enterprises.ts:59-68`) |
| Amount derivation | `annualPaymentCents = round(acres * 6_500 * remainingDays / 365)` where `remainingDays = max(1, 365 - clock.day + 1)` | source-verified (`land-enterprises.ts:264-267`) |
| Persisted payment | stored on the enrollment as `annualPaymentCents` (integer cents) | source-verified (`land-enterprises.ts:274-279`) |
| Ledger posting | `postLedgerEntry(..., 'land-payment:${enrollment.id}')`: credit `gov_payments`, debit `cash`; `finance.cashCents` set from `accountBalanceCents(ledger,'cash')` | source-verified (`land-enterprises.ts:288-307`) |
| Idempotency | once-key; replaying the same key returns the unchanged ledger | source-verified (`land-enterprises.ts:297`; committed test `tests/land-enterprise-gates.test.ts:158-175`) |
| Night posting | `advanceLandEnterpriseNight` never re-posts the payment; it only sweeps expiry and breaches duties | source-verified (`land-enterprises.ts:579-686`) |
| Published payment day | `paymentDueDay: 30` on the band and on the persisted enrollment; **never read** by any engine path | source-verified (grep for `paymentDueDay` over `src/`) |
| NAV | `landEnterpriseNavBucket` sums `annualPaymentCents` of active enrollments; `assembleNav` exposes `landEnterpriseReceivable` but **excludes it from `total`** (`scoring.ts:1054-1090`); cash already contains the payment | source-verified (`land-enterprises.ts:810-825`; `scoring.ts:929`, `:1054-1090`) |
| Observation | enrollment result and `get_land_enterprise_status` expose `annualPaymentCents`, `paymentDueDay`, bands and `clawbackPreviews` | source-verified (`registry/land-enterprises.ts:55-60`, `:147-151`) |

## Gate results

| Gate | Result | Evidence |
|---|---|---|
| One payment posts once | **Pass** | Keyed ledger entry; Night does not rebook; committed test asserts replay returns same ledger. |
| Amount from persisted acres and rate, not caller label | **Pass** | Only `acres` is caller input; rate is the constant authority; amount then persisted. |
| Posts on the documented day | **Fail** | Day 30 is advertised on band and enrollment but no code consumes it. Payment is prorated from enrollment day. |
| Counted once in NAV | **Pass** | `total` includes cash but not `landEnterpriseReceivable`; committed test asserts `after.total - before.total == amountCents`. |
| Durable across year boundary | **Pass** | Ledger and `cash` persist; the enrollment is swept at the new year and its duty/obligation record is removed. |

## Evidence matrix

| Check | Result | Class |
|---|---|---|
| `paymentDueDay` read by any production path | **No** — written/published only | source-verified |
| Payment posts at enrollment, prorated by remaining days | Present | source-verified |
| Caller can set payment amount | **No** | source-verified |
| Ledger entry once-key `land-payment:<id>` | Present | source-verified |
| Night caller rebooks payment | **No** | source-verified |
| NAV total double counts the payment | **No** — bucket excluded from total | source-verified |
| `landEnterpriseReceivable` bucket value equals full paid `annualPaymentCents` | Present, mislabelled as a receivable; excluded from `total` | source-verified |
| Committed test "enrollment payment is counted once in NAV" | `tests/unit/engine/land-enterprises.test.ts:318-335` | committed-artifact |
| Runtime payment-day probe | **Not run** | — |

## Findings raised

- **CE-03 (Medium)** — published `paymentDueDay` is not honoured; payment is prorated at enrollment.
- **CE-02** — re-audited and **closed** as a NAV double-count; residual labelling issue only (see findings-and-fixes.md).

**Post-implementation note (2027-01-01):** Stage verdict is now **Pass**. The payment day is resolved by design as **enrollment-time authority**: bands and enrollments publish `paymentAuthority: 'enrollment'` and `paymentDueDayAdvisory: true`, so the advertised day is no longer a dead promise. The payment posts once under the keyed `land-payment:<id>` entry, is counted once in NAV, and `get_land_enterprise_status` now publishes a read-only `opportunityCost` comparison against the best annual-crop gross margin (CE-03 resolved, CE-05 closed). Evidence: fixed-seed probe `probes/probe-conservation-easement.seed.ts`, `tests/land-enterprise-gates.test.ts`, `v6-conservation-lease-fixes.test.ts` (CF-06, CF-10).
