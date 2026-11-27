# Stage 12 — Profit, invariants and repeatability

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe. No seed profitability claim.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| Quote → booking → completion → drainage outcome → NAV | `machinery.ts:2475-2510,2865-2877`; `coop-system.ts:783-786`; `scoring.ts:968-1010` | source-verified | Trace complete |
| Pool reseeding / score durability | `contractor-capacity.ts:136,167`; `reputation.ts:199-239` | source-verified | Mechanics present |
| Guard paths fail safely (week-38, blowout, 0%, phase, cancellation) | stages 4/6/7 | source-verified | Present except trafficability TD-03 |
| Technical vs economics | separated | source-verified | Support partial; economics adverse at fixed 95000¢ |

## Trace
A season can quote, book nine weeks ahead, install tile through the persisted field state, suffer/repair a blowout and control the outlet, with one balanced posting. The drainage state survives ticks (`agronomy-field-weather.ts:127-154`) and is priced via `structures`/land in NAV (`scoring.ts:1022-1042`). Reputation and pool reseed across years; `bookedCrewDaysForWeek` respects `dueYearIndex` (`machinery.ts:500-507`). The economics are source-derivable as a charge of `95000¢ × field.acres` (`tile-drainage.ts:72`, `machinery.ts:2374`), not the advertised 12000–30000¢ curve. No fixed-seed run was executed; no runtime profitability or harness claim is made.

## Verdict
**Partially functional** — real durable field effect, but advertised pricing is dead and one trafficability/no-till gate is missing.
