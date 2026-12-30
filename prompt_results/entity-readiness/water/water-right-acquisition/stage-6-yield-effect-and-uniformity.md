# Stage 6 — Yield effect and uniformity

Scope: distinguish advisory `yield.ts#waterStressFactor` from live `soil.ts#waterStress`;
verify pivot uniformity, walk inspection, VRI and sensor advice wiring; a clogged pivot
must cost yield on the served fields.

## Evidence matrix

| Check | Exact source | Callers | Evidence | Pass |
|---|---|---|---|---|
| `yield.ts#waterStressFactor` advisory | `engine/yield.ts:184` (`export const waterStress = waterStressFactor`) | no production caller (only `api-manifest`, `validity/authority-map`, `observe-alerts` advisory label) | source-verified | advisory (not a finding) |
| Live `soil.ts#waterStress` | `engine/soil.ts` | `agronomy.ts:134`, `automation.ts:39`, `tools/registry/observability.ts:132`, `spatial-nutrients-spray-health.ts:56` | source-verified | yes |
| `pivotUniformityFactor` | `water-rights.ts` line 987: `≥85 → 1`, else `round(max(0.5, 0.55 + pct/200),3)`, `clogged = pct < 70` | `applyIrrigateCompletion`, `fieldDecisionProjection.waterService.pivotUniformityFactor`, `walkPivotInspection` | source-verified | yes |
| `walkPivotInspection` | `water-rights.ts` line 1008 | `applyIrrigateCompletion` (pivot notice), `inspect_pivot` handler | source-verified | yes |
| `inspect_pivot` tool | `tools/registry/field-work.ts` line 483 (order 15.16, `*`) | — | source-verified | yes |
| `setVariableIrrigation` | `variable-irrigation.ts` (line 130) | `set_variable_irrigation` tool; imagery prescription | source-verified | yes |
| `variableIrrigationFactor` | `variable-irrigation.ts` | `applyIrrigateCompletion` line 1903 | source-verified | yes |
| `sensorIrrigationAdvice` | `sensor-irrigation.ts` line 265: noisy `observedMoistureMm = soil.waterMm + error`, target 75% FC, capped 50 mm | `schedule_irrigation` tool; `observe-views.ts:4935` | source-verified | yes |
| Clogged pivot costs yield | uniformity factor multiplies effective mm into `soil.waterMm`; `waterStress(soil)` drives agronomy/et-deficit yield | `applyIrrigateCompletion` → soil → `agronomy.ts` | source-verified | yes |

## Full trace

- **Exposed:** `inspect_pivot` (phase `*`, field_work), `set_variable_irrigation` (phase
  `M/A/E`, field_work, order 146), `schedule_irrigation` (M/A/E, 146.5), `schedule_fertigation`
  (M/A/E, 147). `inspect_pivot` accepts `uniformity_pct` and `service` and routes service
  through the priced `servicePivot` authority (`PIVOT_SERVICE_GAIN = 8`).
- **Reachable:** all admitted unconditionally; `schedule_irrigation` returns
  `NO_IRRIGATION_NEEDED` when advised mm is 0; `FIELD_IS_ENERGY_SITE` guard present.
- **Executed:** `applyIrrigateCompletion` resolves `uniformityPct` from persisted
  `field.pivotUniformityPct` first (`resolveIrrigationAuthority`), computes
  `uniformityFactor`, writes `PIVOT_UNIFORMITY` notice when `underWateredShare > 0`,
  and applies `deliveryFactor` to effective mm.
- **Effective:** the effective-mm path feeds `soil.waterMm`; `soil.ts#waterStress` is a
  live multiplier in `agronomy.ts`/`automation.ts`. VRI per-zone settlement writes
  `zone.soilWaterMm` and `field.vriSettlement`, so a starved zone keeps its loss.
- **Observable/recoverable:** `walkPivotInspection` returns `clogged`,
  `underWateredShare`, `recommendation`; `get_water_status.fields[].windowAdvice` and
  `waterService.pivotUniformityPct/pivotClogged/pivotUniformityFactor` disclose state.
- **Settled/durable:** `vriSettlement` persists on the field; `sensorIrrigationAdvice`
  publishes `observedMoistureMm` (noisy) and never the hidden `soil.waterMm`.
- **Repeatable/economical:** `servicePivot` costs 6,000c and raises uniformity 8 points.

## Deficiency

- WRA-07 (Low): `set_variable_irrigation` refusal returns `{ code, data: {} }` (no
  reason/enabling tool). Validation itself is correct (duplicates, unknown zones, factor
  outside 0.5–1.5 all refused).

## Outcome

Yield effect and uniformity are live and consequential; advisory vs live helpers are
correctly distinguished. Source-verified; runtime not re-probed.
