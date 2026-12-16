# Stage 5 — Heat damage

Question: does over-drying dock grade at settlement?

## What works

- **source-verified** `src/farmbench/engine/drying.ts#heatDamageShare` returns 0 at or below `MAX_DRYING_AIR_TEMP_C` (60) and scales `(temp − 60)/40 × wetness × hours × 0.05`, capped at 1. `maxDryingAirTempCForCrop` returns the 35 C dry-bean ceiling and 60 C otherwise.
- **source-verified** `effectiveDryingAirTempC(stateDryer)` reads `state.dryer.airTemperatureC` and clamps 0..120, falling back to 60 when absent; the `dry_batch` result reports `dryingTempSource: 'persisted_dryer_state'` and computes `heatShare` from it.
- **source-verified** the heat share feeds lot value/grade at settlement.

## Gaps

- **source-verified** no code writes `state.dryer.airTemperatureC`: `automation-effects.ts:834` only reads it, and the storage tool writes fuel but not the setpoint. With the fallback at exactly 60, `heatDamageShare` is always 0 - heat dockage is unreachable (the prompt's "[Medium]" caveat is confirmed).
- The dry-bean 35 C ceiling is checked only when a setpoint exists, so it is also unreachable.

## Fix

- Add a setpoint writer (`manage_storage action=set_drying_temp`) validated against `maxDryingAirTempCForCrop(lot.productId)`, and default the persisted dryer temperature to the crop ceiling rather than the generic 60.
