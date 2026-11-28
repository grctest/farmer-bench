# Stage 6 — Yield effect and uniformity

Distinguishes advisory helpers from live yield effects.

| Claim | Evidence | Class |
|---|---|---|
| Advisory | `engine/yield.ts#waterStressFactor:89` exported as `waterStress` (`:175`), no production caller | source-verified |
| Live | `engine/soil.ts#waterStress:620` reaches yield via field soil water | source-verified |
| Uniformity | `#pivotUniformityFactor:601` (≥85%→1 else `max(0.5,0.55+pct/200)`), `#walkPivotInspection:622` | source-verified |
| VRI | `setVariableIrrigation` → `settleVariableIrrigation` at `water-rights.ts:1200` | source-verified |
| Sensor advice | `sensorIrrigationAdvice` → `schedule_irrigation` (`crop-animal-expansion.ts:285`) with noisy hidden moisture | source-verified |
| Clogged pivot cost | uniformity/uniformity outcome enter `deliveryFactor` (`water-rights.ts:1179-1213`) → soil/yield | source-verified |

**Trace:** field state → uniformity/VRI/sensor → effective mm → soil water → live yield.
**Verdict:** PASS.
