# 03 — Scheduling

Constraint exercised: `irrigate_field`, `schedule_fertigation`, `schedule_irrigation`,
`set_variable_irrigation`, energy cost, stage weights.

## Docs (docs-verified)

- `lat.md/land-water.md#Irrigation timing` — `irrigationStageWeight` "scales demand by crop stage";
  `IRRIGATION_STAGE_WEIGHTS` peaks at 1.5 (corn flowering), 1.4 (soybean/potato grain fill),
  1.3 (sugar-beet vegetative); seedlings 0.7, mature/failed 0.5; `irrigationEnergyKwh` divides by
  pump efficiency (0.05..1) at 1.8 kWh/ML, priced at 12 c/kWh.
- `lat.md/land-water.md#Farm utilities` — `setVariableIrrigation` stores bounded per-zone
  multipliers; `variableIrrigationFactor` scales effective water in settlement;
  `schedule_fertigation` "books irrigation and fertilizer orders atomically, returns each
  persisted order's scheduler status, and rolls both back if fertilizer booking fails".
- `lat.md/land-water.md#Irrigation hazards and frost` — `pivotUniformityFactor` floors delivered
  depth at 0.5 for a clogged pivot.
- `lat.md/weather.md#Work windows` — trafficability gate for field work.

## Source (source-verified)

- `src/farmbench/tools/registry/field-work.ts` — `irrigate_field` (order 15.1) calls
  `createIrrigateWorkOrder` then `assertIrrigationOrderGates`; returns the work order plus
  `warnings: ['setback_unknown:state_distances_required']` when distances are absent.
- `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion` — clamps `appliedMm` to
  `min(effectData.mm, remainingRightMm, remainingCapacityMm)`; `capacityClampNotice`;
  `deliveryFactor = stageWeight * uniformityFactor * setback.efficacyFactor`;
  `effectiveMm = appliedMm * deliveryFactor` (per-zone VRI settles each zone).
  Charged volume is `appliedMm`; `effectiveMm` is what enters soil.
- `src/farmbench/engine/variable-irrigation.ts#setVariableIrrigation` — zones from
  `managementZones` or `zones`; factor 0.5–1.5; ≤ `MAX_VRI_ZONES = 6`; unknown/duplicate zones
  rejected.
- `src/farmbench/tools/registry/crop-animal-expansion.ts` — `set_variable_irrigation` (146),
  `schedule_irrigation` (146.5, uses `sensorIrrigationAdvice`), `schedule_fertigation` (147:
  calls `assertIrrigationOrderGates` on the irrigation half first, then
  `createFertilizerWorkOrder`).
- `src/farmbench/engine/water-rights.ts#irrigationWindowAdvice` / `IRRIGATION_STAGE_WEIGHTS`.

## Runtime (runtime-probed, seed 1)

| Call | Outcome |
|---|---|
| `set_variable_irrigation Z-01 1.2 / Z-02 0.7` | `OK`, stored on `field.variableIrrigation` |
| `set_variable_irrigation` unknown zone | `VALIDATION_ERROR` (no partial write) |
| `irrigate_field 2 mm` | `OK`; WO `irrigate_run`, status `active`, then `paused_operator` next tick; no water applied until completion |
| `schedule_irrigation` | `NO_IRRIGATION_NEEDED` (soil 140 vs target 150) |
| `order_imagery` + `apply_imagery_prescription` | 45,000 c; overwrote both zone factors to 0.7 |
| `schedule_fertigation` (fresh 40-ac start, 5 mm) | `WELL_CAPACITY_EXCEEDED` — the irrigation gate fires before the fertilizer inventory check |

The unit test `tests/unit/engine/v3-water-irrigation-fixes.test.ts` ("v3 fertigation atomicity")
expects `INSUFFICIENT_INVENTORY` and fails with `WELL_CAPACITY_EXCEEDED`.

## Observations

- **Stage weight creates water rather than scaling demand/value.** The pinned test
  `tests/unit/engine/irrigation-winter-frost.test.ts` ("same mm inside vs outside the peak
  window") asserts a 5 mm pass at corn flowering raises soil water by 7.5 mm, while the same pass
  at vegetative raises it by 5 mm. The pumped volume, right debit and electricity bill use
  `appliedMm` (5 mm), so peak-window irrigation delivers 1.5× the billed volume into soil. This is
  an intentional value abstraction but contradicts the doc wording "scales demand by crop stage"
  and should be described as "scales delivered value".
- **`schedule_fertigation` gate order** makes the atomic rollback path unreachable on the opening
  farm: the water gate rejects first with a well-capacity code, so the documented
  `INSUFFICIENT_INVENTORY` rollback is never exercised (failing test).
- `irrigate_field` creates an `irrigate_run` work order that requires an operator (it paused as
  `paused_operator` on the next tick in the probe); the agent must activate/schedule it to apply water.
