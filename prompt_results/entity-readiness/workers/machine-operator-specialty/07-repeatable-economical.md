# Safety, PPE and health.

## Scope

Verify `PPE_PROFILES` define the required protective equipment for machinery work and that the work order checks or consumes it, that `LABOUR_FILING_IDS` cover required operator filings, and that `heatInjuryFactor` raises injury risk in hot conditions. Check that missing PPE, an expired filing or a heat injury materially changes the outcome and is observable, not just a notice, and that the operator's health state persists across Night passes.

## Gate assessment — Repeatable and economical

| Stage | Repeatability / economy | Evidence class | Result |
|---|---|---|---|
| 1 | Rehire yields fresh unique worker, no silent skill duplication | source-verified | Pass |
| 2 | Repeated bad-condition attempts stay refused | source-verified | Pass |
| 3 | Second certification attempt blocked by cooldown | source-verified | Pass |
| 4 | Daily hour cap and no-show roll reproduce per seed | source-verified | Pass |
| 5 | Guard paths roll back without minting crop work | source-verified | Pass |
| 6 | Second payroll call cannot move cash | source-verified | Pass |
| 7 | Injury/illness state persists across a second season | source-verified | Pass |
| 8 | Coaching/warning bounded per worker | source-verified | Pass |
| 9 | Service cycle repeats each 100 h / 500 km | source-verified | Pass |
| 10 | Cold/lay-up/fuel gates repeat each season | source-verified | Pass |
| 11 | Combine loss applies once per lot, repeatable per order | source-verified | Pass |
| 12 | Contractor capacity pool resets per weekly seeded draw | source-verified | Pass |
| 13 | Fixed-seed 365-day run / second cycle | **not probed** | Unknown |

## Technical support vs economic viability

- **Technical support:** source-verified support for every stage, with the open
  gaps F-01, F-02, F-03, F-04, F-06, F-07, F-09. No harness-fault or state-
  corruption defect was proven source-only.
- **Economic viability:** **not established.** No fixed-seed 365-day dispatcher
  run was executed (a minimal fixed-seed probe is optional only with explicit
  operator authorization). Generic reference profitability and a single seed are
  not evidence of machine-operator role profitability.
- Guard paths fail safely at source level: rejected activation/order returns the
  pre-mutation state; maintenance defers without partial posting when cash is
  short; dry fuel draw pauses before wear.

## Status

- Evidence class: `source-verified` (economic result: not probed)
- Runtime probe: not performed
- Outcome: repeatable at source level; economical result unknown
