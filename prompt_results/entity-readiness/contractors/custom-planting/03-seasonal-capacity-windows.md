# Stage 3 - Seasonal capacity windows

**Claim under test:** peak week 6 with a 3-week Gaussian spread and 30 base crew-days x 0.85-1.15 concentrate demand at the optimum planting date; booked share is visible; peak exhaustion returns `CONTRACTOR_UNAVAILABLE`; the scan finds a slot satisfying both capacity and the soil-temperature gate.

**Verdict: Partially functional (`PL-01`).**

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Pool 30 x 0.85-1.15 | `src/farmbench/engine/contractor-capacity.ts:121-142` | source-verified | Pass - 26..35 crew-days |
| Gaussian share around 6 | `contractor-capacity.ts:150-175` | source-verified | Pass |
| Exhaustion specific | `contractor-capacity.ts:396-431`; `hire-contractor.ts:550-571,713-734` | source-verified | Pass |
| Booked share visible | `src/farmbench/tools/registry/machinery.ts:459-509,1963-1986` | source-verified | Pass |
| Soil-temperature gate is separate | `src/farmbench/tools/registry-work-order-planting.ts` (frost/soil checks) | source-verified | Pass - the hire does not claim to satisfy it |
| Immediate drawdown | `hire-contractor.ts:701-712,1088-1153` | source-verified | Fail (`PL-01`) |
| Price cannot buy capacity | `contractor-capacity.ts:354-431` | source-verified | Pass |

## Trace

- **Public tool/action.** `hire_contractor`, `plant_field`, `get_contractor_market`, `get_machinery_status`.
- **Registration and availability.** Stage 1.
- **Handler.** Quote/booking; planting gates in `plant_field`.
- **Engine mutation.** Booked items persist crew-days; immediate none.
- **Scheduler/Night caller.** Settlement.
- **Persisted state and invariants.** Stage 4.
- **Observation and alerts.** Plant quotes are in the compact slice (`src/farmbench/engine/observe-views.ts:4911-4941`); booking row year caveat `PL-06`.
- **Ledger/NAV.** Stage 5.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `PL-01` (High), `PL-02` (Medium).
