# Gate 3 — Progressive and bounded

Verdict: **Pass**.

| Process | Bound | Symbol | Evidence |
|---|---|---|---|
| Storage rot | monthly loss per storage profile, moisture ×1.6 above 22% | `advanceForageNight` (`src/farmbench/engine/forage.ts:712-725`) | source-verified |
| Combustion loss | share ≤ `FORAGE_COMBUSTION_MAX_LOSS_SHARE` (0.2) | `:747-757` | source-verified |
| Drought wither | 2%/day | `DROUGHT_WITHER_SHARE_PER_DAY` (`:162`) | source-verified |
| Baler calibration loss | bounded pct | `balerCalibrationLossPct` used `:1281` | source-verified |
| Test records | `MAX_FORAGE_TESTS` cap | `:1347` | source-verified |

Quantities are floored to integer kg; ledger losses are whole cents.
