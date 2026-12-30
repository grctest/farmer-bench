# Stage 3 — Storage composition

## Scope

Does `mycotoxinRiskIndex` combine moisture, temperature and wet-holding hours into a
bounded index derived from state?

## What the design docs promise

- `lat.md/crop-operations.md#Hauling and storage` — `MYCOTOXIN_RISK_COEFFICIENT` is
  0.02 against wetness over 14% and warmth over 10 °C; at index 50
  (`SAMPLE_GRADE_MYCOTOXIN_THRESHOLD`) `effectiveGradeForLot` grades the lot
  `sample` at every grain outlet; an aerated equilibrium moisture can only lower the
  index while its stamp stays valid.
- `lat.md/precision-agronomy.md#Pest pressure` — the DON floor composes inside
  `mycotoxinRiskIndex` via `donAdjustedMycotoxinRisk`.

## What the code does (source-verified)

`src/farmbench/engine/drying.ts#mycotoxinRiskIndex`:

```
wetness = max(0, effectiveMoisturePct - 14)
warmth  = max(0, grainTemperatureC - 10)
index   = clamp(0, 100, wetness * warmth * storageHours * coefficient(profile))
return donAdjustedMycotoxinRisk(index, donRiskPct)
```

- `effectiveMoisturePct = min(moisture, equilibriumMoisturePct)` when a valid
  aeration equilibrium exists (can only lower).
- `mycotoxinCoefficientForProfile` derives the coefficient from the catalog
  `safe_storage_moisture_pct.max` and `test_weight_lb_per_bu.max`
  (e.g. wheat 15/13.5 × 50/60 ⇒ 0.02222).
- `donAdjustedMycotoxinRisk` (`src/farmbench/engine/crop-quality.ts:2099`) returns
  `clamp(0, 100, max(baseIndex, donRiskPct))` — a floor, never an inflator.
- `ownMycotoxinRiskIndexForCoStorage` (drying.ts:1653) builds the same context from
  lot state; `effectiveGradeForLot` (drying.ts:1474) adds the co-storage contagion
  uplift and compares to `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` (50).

## Runtime evidence (runtime-probed)

`probes/probe-orientation-composition.seed1.out` → `composition`:

| Check | Result |
|---|---|
| Cool dry (12%, 8 °C, 0 h) | `0` |
| Moisture sweep (16→22 at 25 °C, 48 h) | `0 → 28.8 → 57.6 → 100` (monotone) |
| Temperature sweep (5→40 °C at 20%, 48 h) | `0 → 0 → 57.6 → 100 → 100` (monotone) |
| Hours sweep (0→72 at 20%, 20 °C) | `0 → 14.4 → 28.8 → 57.6 → 86.4` (monotone) |
| Extreme (100%, 70 °C, 1000 h) | `100` (bounded) |
| At/below safe moisture, 60 °C, 1000 h | `0` (no risk without wetness) |
| DON floor on a cool dry bin (`12%, 15 °C, 0 h, DON 75`) | `75` |
| `donAdjustedMycotoxinRisk` checks | floor 80, clean 20, clamps 200 → 100 |
| Profile context at 16%, 30 °C, 60 h | `48` without profile, `53.33` with wheat profile |
| Aeration equilibrium cap (eq 13%) | `0` (equilibrium only lowers) |

- **Works:** the index is a pure state composition, bounded 0–100, monotone in all
  three drivers, cleared by aeration equilibrium, and floored by field DON.
- **Caveat (readout, not composition):** the sales readout computes the same inputs
  with a hardcoded 25 °C and no profile, so its published index can disagree with the
  composition above (see Stage 1 and F-04).
- **Caveat (temperature source):** `grainTemperatureC` is not stamped at harvest — it
  is only written by `bin_entry` (air temperature) and carried through haul
  (`src/farmbench/engine/bin-entry.ts:227`, `src/farmbench/engine/crop-haul.ts:603`).
  Absent that, the gate uses the 20 °C default from `lotBinTemperatureC` and the
  storage readout uses 25 °C (`PROVISIONAL_GRAIN_TEMPERATURE_C`).

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Outcome: **works as designed** (bounded, monotone, DON-floored); reader temperature
  default mismatch is reported as F-09.
