# Stage 12 — Profit, invariants and repeatability

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe. No seed profitability claim.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| Quote → booking → honour/penalty → cost → feed outcome → NAV | `machinery.ts:2475-2510,2729-2801`; `forage.ts:651-695`; `scoring.ts:968-1010` | source-verified | Trace complete |
| Pool reseeding / score durability | `contractor-capacity.ts:136,167`; `reputation.ts:199-239` | source-verified | Mechanics present |
| Guard paths fail safely (peak, wet swath, 0%, phase, cancellation) | stages 4/6/7 | source-verified | Present |
| Technical vs economic result | separated | source-verified | Support partial, economics unproven |

## Trace
A season can quote, book nine weeks ahead, settle a recorded-only booking, or hire immediately to bale a windrow with state-derived quality/moisture outcomes. Reputation and pool reseed across years; `bookedCrewDaysForWeek` respects `dueYearIndex` (`machinery.ts:500-507`). Guard paths are specific and non-destructive, and no phantom feed is created on cancellation. No fixed-seed run was executed, so no runtime profitability or harness claim is made.

## Verdict
**Partially functional** — technical support source-verified with a semantic divergence on the immediate path; economics not established by source alone.
