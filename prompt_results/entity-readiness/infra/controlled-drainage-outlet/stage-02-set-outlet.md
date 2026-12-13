# Stage 2 — Set outlet

**Result: Functional.** One field-bound record is written per call; the retention ramp it stamps feeds the soil path (CD-M1 applies to the coefficient path).

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Engine writer | `setDrainageOutlet(state, fieldId, mode)` writes `outletControl: mode` and `outletSetDay: clock.day` on the field's drainage record | `src/farmbench/engine/water-operations.ts:698-735` (`:724-728`) | source-verified |
| Unique binding | the field record is the only carrier; there is no separate outlet table to duplicate | `src/farmbench/engine/tile-drainage.ts:28-67` | source-verified |
| Mode authority | `free` or `controlled` only (handler + type) | `src/farmbench/tools/registry/water-operations.ts:282-290`; `water-operations.ts:701` | source-verified |
| Cost | free (`costCents: 0`) | `src/farmbench/engine/water-operations.ts:733` | source-verified |
| Retention function | `controlledDrainageRetention` = 0 for `free`; for `controlled`, `min(0.6, 0.35 + min(ageDays,30)/100)` where age is from `outletSetDay` | `src/farmbench/engine/water-operations.ts:763-777` | source-verified |
| Reset | switching to `free` returns retention 0; re-setting controlled resets the age to 0 | `src/farmbench/engine/water-operations.ts:773-776` | source-verified |
| Status readout | `outletControl`, `outletSetDay` and `retentionPct` are projected in `get_drainage_status` | `src/farmbench/tools/registry/infrastructure.ts:954-964` | source-verified |
| Observation readout | `drainageRetentionReadout` publishes the fraction with the set day and blocked flag | `src/farmbench/engine/observe-views.ts:637-652` | source-verified |

## Trace

`manage_water_ops action=outlet field_id=F-001 mode=controlled` → `setDrainageOutlet` → `field.drainage.outletControl='controlled'`, `outletSetDay=day` → next agronomy tick: `controlledDrainageRetention(field.drainage, completedDay)` is passed as `drainageRetentionFactor` into `tileDrainageForSoilWater` and `updateSoilWithFlux` (`agronomy-field-weather.ts:306-327`). A second call with the same mode is content-idempotent (same values, new object) and a call with `free` disables retention.
