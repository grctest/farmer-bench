# 03 — Single payment

Stage question: do `verifyEcosystemCreditsForYear` and
`ecosystemCreditPaymentCents` pay once per verified program-year, no caller
price, no cross-programme duplicate? **Yes on the live paths; two Night
auto-settle paths share one guard.**

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Price authority | `ecosystemCreditPaymentCents = round(credits × program.credit_price_cents)` (catalog price; throws on negative/non-finite credits) (`ecosystem-markets.ts:761-769`). No caller price key is read by verify/settle tools | source-verified |
| One-year issuance | `verifyEcosystemCreditsForYear` issues exactly 1 year of credits (`ecosystemCreditUnits(program, acres, 1, uncertainty)`), recomputes quote (`:466-490`); repeat verify same year returns the record unchanged (`:466-468`) | source-verified |
| Cross-programme guard | `ecosystemStackingConflict` finds any active (pending/enrolled/verified) record with same `fieldId`+`startedYearIndex`; verify rejects with `PROGRAM_CONFLICT` (`:287-298,434-447`), and `verifyEcosystemCreditsFromState` re-checks (`:534-547`). Committed test (`ecosystem-evidence.test.ts:85-134`) | source-verified + committed-artifact |
| Quote at verification | `settlementQuoteCents` stamped from catalogue price (`:398-401,486-489`) — Night settlement pays the quote, not a recomputation | source-verified |
| Manual settle | `settle_ecosystem_credits`: record must be `verified`, note ≠ `credits settled` else `ALREADY_SETTLED`; posts debit cash / credit other_income, syncs cash (`advanced-systems.ts:1771-1852`) | source-verified |
| Night auto-settle (×2) | `expireEcosystemRecordsForState` (via compliance Night sweeper, `compliance.ts:252`) and financial-lifecycle expiry (`financial-lifecycle.ts:244-296`) both pay only when note ≠ `credits settled` and record was `verified` at sweep start; both stamp the note | source-verified |
| NAV single count | `ecosystemCreditsNavCents` counts verified **and not settled** records only (`ecosystem-markets.ts:581-598`); scoring fold uses it (`scoring.ts:151-172`), so NAV and settled cash never double-count the same record | source-verified |

## Trace

Verify (state path) → `status:'verified'`, `creditsIssued` (1yr), quote →
NAV bucket = quote − registry fee while unsettled → either manual
`settle_ecosystem_credits` or expiry Night sweep posts cash once and stamps
`note:'credits settled'` (+ `settledYearIndex/Day` on the compliance path) →
NAV bucket drops the record, cash carries the value. Terminal-basis rule
holds: value counted exactly once, in exactly one of NAV / cash.

## Residuals

- The manual settle guard checks the note only (`advanced-systems.ts:1791`),
  while `ecosystemCreditsSettled` (`ecosystem-markets.ts:359-365`) also
  honours `settledYearIndex/Day`. Consistent today (Night path sets both),
  fragile if a future path sets only the dated stamps — F101-06 (Low).
- Short-term (1-year) records enrolled mid-season expire the *next* crop year
  on the enrolment anniversary (`ecosystem-markets.ts:170-189`), outside a
  365-day horizon; in-horizon cash therefore depends on the manual settle
  tool, which exists and is disclosed via contract-end deadlines (stage 05).
