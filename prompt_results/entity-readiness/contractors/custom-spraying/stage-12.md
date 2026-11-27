# Stage 12 — Profit, invariants and repeatability

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe. No seed profitability claim.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| Quote → booking → (gated) spray / penalty → locked cost → NAV | `machinery.ts:2475-2510,2802-2864`; `coop-system.ts:1108-1198`; `scoring.ts:968-1010` | source-verified | Trace complete |
| Pool reseeding, score and quote history durable | `contractor-capacity.ts:136,167`; `reputation.ts:199-239` | source-verified | Mechanics present |
| Guard paths fail safely | stages 4/7 matrices | source-verified | Present except ungated immediate spray (SP-01) |
| Technical vs economic result | separated | source-verified | Support partial, economics unproven |

## Trace
A season can quote, book nine weeks ahead, run `spray_field` with the booking id (gated), settle once, and gain/lose reputation. Reputation and pool reseeding are persisted; `bookedCrewDaysForWeek` respects `dueYearIndex` (`machinery.ts:500-507`). Guard paths (peak starvation, missing field/phase, below quote on future path, missing product/rate, external labour, cancellation) are specific and non-destructive. The ungated immediate application (SP-01) is a live compliance hole, not a harness crash. No fixed-seed run was executed, so neither technical success nor profitability is claimed at runtime.

## Verdict
**Partially functional** — technical support is source-verified with a material compliance gap; economics not established by a source-only audit.
