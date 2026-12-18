# Stage 5 — Heat damage

Question: does over-drying dock grade at settlement?

## What works

- **source-verified** `heatDamageShare` returns 0 at or below `MAX_DRYING_AIR_TEMP_C` (60) and scales
  `(temp − 60)/40 × wetness × hours × 0.05`, capped at 1 (`drying.ts:1935-1949`).
  `maxDryingAirTempCForCrop` returns the 35 C dry-bean ceiling and 60 C otherwise
  (`drying.ts:1908-1912`), and `cropHeatDamageShare` prices against that per-crop ceiling
  (`:1956-1977`).
- **source-verified** `effectiveDryingAirTempC(stateDryer)` reads `state.dryer.airTemperatureC`,
  clamps 0..120, and falls back to 60 when absent (`drying.ts:1920-1928`). `dry_batch` reports
  `dryingTempSource: 'persisted_dryer_state'` and computes `heatShare` from the plan
  (`storage.ts:1256-1271`, `:1465-1469`).
- **source-verified** a positive heat share docks both value and grade (`heat_damaged`) with an
  idempotency stamp (`storage.ts:1344-1359`, `:1637-1652`; `drying.ts:1979-1999`;
  `grade-discounts.ts:52-53`), and the Night controller applies the same bean haircut through
  `settleNightDriedLot` (`automation-effects.ts:942-947`).

## Gaps

- **source-verified (High, AHA-01)** no code writes `state.dryer.airTemperatureC`. The previous
  report's stronger claim that heat dockage is "always 0" is only true for the 60 C crops: for dry
  beans the 60 C fallback is above the 35 C bean ceiling, so `cropHeatDamageShare` returns a
  positive share on every bean batch. A 5,000 bu bean lot at 18% moisture dried to 13% over the 10 h
  window prices `0.625 × 0.8 × 10 × 0.05 = 0.25` (a 25% value dock) and is stamped
  `heat_damaged`, with no `set_drying_temp` action to reduce the temperature. The 35 C ceiling is
  a priced threshold, never an enforced cap.
- **source-verified (Low, AHA-01)** the field's valid band differs by reader: persisted invariant
  -50..150 (`invariants-extra.ts:1248-1251`) versus the effective clamp 0..120
  (`drying.ts:1920-1928`).
- **source-verified (Low, AHA-01)** the Night dryer note reports bushels and fuel but not the
  heat share or the applicable ceiling (`automation-effects.ts:992-997`), so an automated bean
  batch docks silently.

## Fix

- Add a setpoint writer (`manage_storage action=set_drying_temp`) validated against
  `maxDryingAirTempCForCrop(lot.productId)`; default the persisted dryer temperature to the crop
  ceiling rather than the generic 60; refuse or clearly warn above it.
- Publish `heatDamageShare`/`maxDryingAirTempC` in the Night dryer note, and align the invariant
  band with the effective clamp.
