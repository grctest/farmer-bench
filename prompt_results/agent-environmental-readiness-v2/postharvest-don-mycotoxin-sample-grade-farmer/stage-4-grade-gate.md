# Stage 4 - Grade gate

Does crossing the sample-grade threshold force `sample` in `effectiveGradeForLot` at every outlet, ignoring a caller label?

## Verdict: Fully functional

## Evidence matrix

| Check | Result | Evidence | Class |
|---|---|---|---|
| Shared gate | `effectiveGradeForLot` used by spot, elevator, direct, Night fills | `src/farmbench/engine/drying.ts:964-970` | source-verified |
| Threshold | `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD = 50` | `src/farmbench/engine/drying.ts:856` | source-verified |
| Forces sample | `risk >= threshold ? 'sample' : grade` | `src/farmbench/engine/drying.ts:1063` | source-verified |
| Caller label ignored | grade read from persisted lot state, refusal/bruise/chilling cap first | `src/farmbench/engine/drying.ts:992-1054` | source-verified |
| Co-storage contagion | bounded share of wet mate risk | `src/farmbench/engine/drying.ts:1055-1063,1072-1075` | source-verified |
| Spot settlement grade | `settlementGradeCapForLot(..., profileAwareRisk, threshold)` | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:583-603` | source-verified |
| Direct outlet | `directSaleEffectiveGrade` shares the gate | `src/farmbench/tools/registry/market-channels.ts:126-150` | source-verified |

## Per-stage trace

- **Tool / schema:** all grain outlets (`sell_spot`, elevator delivery, direct, limit orders).
- **Registration / availability:** always on.
- **Handler:** `effectiveGradeForLot` plus `settlementGradeCapForLot`.
- **Engine mutation:** none in the gate; settlement uses the returned grade.
- **Scheduler / Night caller:** Night limit-order fills also call the same gate.
- **Persisted state / invariants:** reads only persisted lot fields (`grade`, `moisturePct`, `wetHoldingHours`, `donRiskPct`, `grainTemperatureC`).
- **Observation / alert:** `sampleGradeSuspected` mirrors the threshold.
- **Ledger / NAV:** the grade discount is applied at settlement.

## Notes

A caller cannot relabel a suspect lot: refusal reasons, bruise/chilling ceilings and the DON-adjusted index are evaluated before the persisted grade is returned. A `sample` lot settles at the engine quote (`lat.md/crops.md#Engine-authoritative settlement`).
