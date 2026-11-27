# Stage 12 — Profit, invariants and repeatability

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe. No seed profitability claim.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| Quote → booking → honour/penalty → cost → real freight → NAV | `machinery.ts:2475-2510,2905-2940`; `crop-haul.ts:139-226`; `scoring.ts:968-1010` | source-verified | Trace complete |
| Pool reseeding / score durability | `contractor-capacity.ts:136,167`; `reputation.ts:199-239` | source-verified | Mechanics present |
| Guard paths fail safely | stages 4/7 | source-verified | Present except CDL/axle absent here |
| Technical vs economic result | separated | source-verified | Support partial, economics unproven |

## Trace
A season can quote, book nine weeks ahead, settle a recorded-only hire and separately deliver grain through the elevator path; an immediate hire can combine hire and haul (TR-02). Reputation and pool reseed across years; `bookedCrewDaysForWeek` respects `dueYearIndex` (`machinery.ts:500-507`). Guard paths are specific and non-destructive. No fixed-seed run was executed; no runtime profitability or harness claim is made.

## Verdict
**Partially functional** — technical support source-verified with material semantic and CDL gaps; economics not established by source alone.
