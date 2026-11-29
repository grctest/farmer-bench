# Stage 4 — Decision reach

Verifies an actionable millimetre target reaches `checkIrrigationFeasibility` and all gates.

| Claim | Evidence | Class |
|---|---|---|
| Advice derived from noisy read | `engine/sensor-irrigation.ts#sensorIrrigationAdvice:66-95` computes `advisedMm` (capped 50) from `observedMoistureMm` vs 0.75 field capacity | source-verified |
| Tool exposed | `schedule_irrigation` at `tools/registry/crop-animal-expansion.ts:285-329` returns `NO_IRRIGATION_NEEDED` when advice ≤ 0 | source-verified |
| Feasibility gates enforced | `:311-319` routes through `assertIrrigationOrderGates` / `createIrrigateWorkOrder` (no-right, burst-pipe, saturated) | source-verified |
| No hidden truth in result | result carries `advice` (noisy observed value), not `field.soil.waterMm` | source-verified |
| Work order activation path | gated order is picked up by the scheduler and Night water pass | source-verified |

**Trace:** `schedule_irrigation` → `sensorIrrigationAdvice` → `assertIrrigationOrderGates` → gated `irrigate` work order → Night settlement.
**Verdict:** PASS.
