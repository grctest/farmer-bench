# Stage 6 - Currency reconciliation

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `financeDelta` is exactly `current.finance[field] - previous.finance[field]`
  for `cashCents`, `debtCents` and `operatingLineCents`, each emitted only when
  the field differs (observe.ts:4734-4752) - so it equals the difference of the
  same fields `buildObservation` publishes (observe.ts:4390-4401).
- A zero delta is omitted rather than emitted as 0, which keeps payloads small
  and is unambiguous for these always-present numbers.

## What is broken or missing

- **NAV ambiguity:** `navCents` is emitted only when *both* sides have a number
  (observe.ts:4753-4757). If the previous view had no NAV, a changed NAV is silently omitted - an absent value is indistinguishable from an unchanged one.
- **Cash delta has no posting evidence:** the delta is computed from finance fields, and `changes.postings` is only today's postings (observe.ts:4766-4770; observe-views.ts:5232-5248). A cash change from a posting outside that slice (or from a non-posting counter) appears as a delta with no corresponding entry the caller can audit. The engine keeps `cash === accountBalance('cash')` at invariants, so the number is right; the *evidence* is not in the delta.
- `financeDelta` does not include any of the other finance buckets (emergencyLoan, etc.).

## Fix

- Emit `navCents` with an explicit `{previous: null, current: N}` shape or mark it `navUnavailable` when a side is absent; attach the ledger posting ids that moved cash by joining the delta to the new postings, or include a `postingsDelta` that reconciles to `cashCentsDelta`.
