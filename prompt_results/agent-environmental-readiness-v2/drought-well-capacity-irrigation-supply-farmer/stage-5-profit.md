# Stage 5 - Profit

Does a fixed-seed drought year show a real yield and cash penalty versus a non-drought counterfactual?

## Verdict: Partially functional

## Evidence matrix

| Check | Result | Evidence | Class |
|---|---|---|---|
| Capacity discount is real | `availability = 1 - severity*0.25` | `src/farmbench/engine/water-rights.ts:293-296` | source-verified |
| Refused water reduces soil water | order refused leaves soil unchanged | `src/farmbench/engine/water-rights.ts:750-760` | source-verified |
| Yield consequence path | ET-deficit yield factors | `src/farmbench/engine/yield.ts#etDeficitYieldFactor`, `lat.md/crops.md#Yield and harvest` | committed-artifact |
| Cash consequence | energy cost posted once | `src/farmbench/engine/water-rights.ts:1786-1806` | source-verified |
| Drought raises energy cash penalty | **No** | `src/farmbench/engine/water-rights.ts:800-816` | source-verified |
| Drought grade ceiling | severity >= 0.6 -> sample, >= 1 -> condemned | `src/farmbench/engine/water-rights.ts:359-367` | source-verified |
| Fixed-seed counterfactual | **Not run** - runtime not authorized | - | - |

## Per-stage trace

- **Tool / schema:** irrigation + harvest + sale.
- **Registration / availability:** standard.
- **Handler:** irrigation settlement, agronomy ET-deficit, harvest grading, market sale.
- **Engine mutation:** soil water, crop quality, lot grade, cash.
- **Scheduler / Night caller:** agronomy per tick; irrigation synchronous.
- **Persisted state / invariants:** rights usedMl <= annual limit; cash non-negative postings.
- **Observation / alert:** water status + drought outlet advisory + grade ceilings.
- **Ledger / NAV:** energy debit; NAV via inventory value and yield.

## Notes

Drought can bite yield through the capacity refusal and through the drought grade ceiling, so a yield penalty is reachable *when the well is near-sized or the drought is severe*. The cash penalty from pumping is not increased by drought, and the capacity discount is only 25%, so on a generously sized well the drought may not bind at all. No paired run measured the delta; marked not re-probed.
