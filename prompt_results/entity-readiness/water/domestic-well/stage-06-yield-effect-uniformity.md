# Stage 6 — Yield effect and uniformity

Distinguishes advisory helpers from live yield effects.

| Claim | Evidence | Class |
|---|---|---|
| Advisory | `engine/yield.ts#waterStressFactor:89` exported as `waterStress` (`:175`) with no production caller | source-verified |
| Live | `engine/soil.ts#waterStress:620` reaches yield via soil state | source-verified |
| Uniformity | `engine/water-rights.ts#pivotUniformityFactor:601` (≥85%→1, else `max(0.5, 0.55+pct/200)`), `#walkPivotInspection:622` | source-verified |
| VRI | `setVariableIrrigation` (`variable-irrigation.ts:138`) → `settleVariableIrrigation` called at `water-rights.ts:1200` | source-verified |
| Sensor advice | `sensorIrrigationAdvice` → `schedule_irrigation` (`crop-animal-expansion.ts:285`) with hidden noisy moisture | source-verified |
| Clogged pivot cost | `uniformityFactor`/`walkPivotInspection` applied in `deliveryFactor` (`water-rights.ts:1179-1213`) → effective mm → soil/yield | source-verified |

**Trace:** field state → uniformity/VRI/sensor → effective mm → soil water → live yield. Advisory helper correctly uncalled.
**Verdict:** PASS.
