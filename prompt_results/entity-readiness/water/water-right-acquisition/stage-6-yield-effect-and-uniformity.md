# Stage 6 — Yield effect and uniformity

**Verdict: Fully functional** · Evidence class: **source-verified**.

The live `soil.ts#waterStress` reaches yield through the agronomy path; `yield.ts#waterStressFactor` is an advisory helper with no production caller. Pivot uniformity, inspection, VRI factors and noisy sensor advice are wired where claimed, and a clogged pivot reduces the water actually stored in soil water on the served field.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Advisory `yield.ts#waterStressFactor` has no production caller | callers limited to public barrels + `validity/authority-map.ts` | source-verified |
| Live `soil.ts#waterStress` reads persisted soil water | `soil.ts#waterStress:673-680`; agronomy consumers at `agronomy.ts:1949`, `spatial-nutrients-spray-health.ts:476`, `automation.ts:599` | source-verified |
| `pivotUniformityFactor` (≥85 → 1, else `max(0.5, 0.55+pct/200)`) | `water-rights.ts#pivotUniformityFactor:987-1005` | source-verified |
| `walkPivotInspection` live | `water-rights.ts#walkPivotInspection:1008-1028`; `tools/registry/field-work.ts#inspect_pivot:505-569`; settlement `applyIrrigateCompletion:1875` | source-verified |
| `setVariableIrrigation` bounds 0.5–1.5, rejects duplicates/unknown zones | `variable-irrigation.ts#setVariableIrrigation:136-164`; tool `crop-animal-expansion.ts:280` | source-verified |
| `variableIrrigationFactor` / zone settlement affects soil | `variable-irrigation.ts#variableIrrigationFactor:79-93`, `#settleVariableIrrigation:101-125`; settlement `applyIrrigateCompletion:1890-1904` | source-verified |
| `sensorIrrigationAdvice` noisy hidden moisture | `sensor-irrigation.ts#sensorIrrigationAdvice:239-268`; tool `schedule_irrigation` (`crop-animal-expansion.ts:294`) | source-verified |

## Complete trace

- **Public tool/action + schema**: `inspect_pivot` (phase `'*'`, optional `uniformityPct|uniformity_pct`, `service`); `set_variable_irrigation` (`crop-animal-expansion.ts`, per-zone `rates`); `schedule_irrigation` (sensor advice → `irrigate_field` order).
- **Registration/availability**: one entry each; `irrigate_field` shares `assertIrrigationOrderGates`.
- **Handler**: `inspect_pivot` records a bounded metered uniformity or clears clogs to 95 on service; `setVariableIrrigation` refuses malformed batches; `sensorIrrigationAdvice` draws a seeded noisy reading and never publishes hidden truth.
- **Engine mutation**: settlement multiplies effective mm by stage weight × pivot factor × setback efficacy and writes per-zone/whole-field `soil.waterMm`; a clogged pivot emits `PIVOT_UNIFORMITY` notice and stores `pivotUniformityPct`.
- **Scheduler/Night caller**: irrigation work-order completion; no separate uniformity Night pass needed.
- **Persisted state/invariants**: `field.pivotUniformityPct`, `field.variableIrrigation`, `field.vriSettlement`, zone `soilWaterMm`; invariants validate water/cost seams.
- **Observation/alert**: `fieldDecisionProjection.waterService.pivotUniformityFactor`, `pivotClogged`; `PIVOT_UNIFORMITY` notice names nozzle cleaning as the remedy.
- **Ledger/NAV settlement**: energy cost is based on applied (pumped) mm, not the uniformity-discounted effective mm — over-watering a clogged pivot is charged in full.
- **Exact source symbol**: `water-rights.ts#pivotUniformityFactor`, `#walkPivotInspection`, `#applyIrrigateCompletion`; `soil.ts#waterStress`; `variable-irrigation.ts#setVariableIrrigation`; `sensor-irrigation.ts#sensorIrrigationAdvice`.

## Finding

No open finding. Scope guardrail confirmed: `yield.ts#waterStressFactor` is advisory (exported only through public barrels), while `soil.ts#waterStress` is the live yield input.
