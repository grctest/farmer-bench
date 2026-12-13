# Stage 5 — Nightly decay and grade/spoilage

**Result: Partially functional.** The nightly bunch decay caller is live and uses persisted temperature/RH, but a failed cooler asset does not accelerate decay (FC-H1).

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Night caller | `advanceStoredCropQuality` runs in the agronomy Night pass | `src/farmbench/engine/agronomy.ts:2150`; `src/farmbench/engine/crop-quality.ts:1217-1290` | source-verified |
| Flower branch | ornamental handling class decays by vase life, not grain/produce rot | `src/farmbench/engine/crop-quality.ts:1225-1240` | source-verified |
| Once per day | `lastFlowerDecayOrdinal` prevents a second decay on the same ordinal | `src/farmbench/engine/crop-quality.ts:1241-1256` | source-verified |
| Holding inputs | cooler structure's `holdingTempC`/`holdingRhPct` when linked, else the lot's stored values | `src/farmbench/engine/crop-quality.ts:1257-1282` | source-verified |
| Holding mode | `'cooler'` only if the linked structure condition > 20, else `'no_cooler'` | `src/farmbench/engine/crop-quality.ts:1262-1270` | source-verified |
| Decay curve | temperature penalty `(T−4)×0.18` capped 3, humidity penalty below 80% capped 2, multiplied by the spoilage factor | `src/farmbench/engine/flower-quality.ts:153-209` | source-verified |
| Grade monotonicity | grade index only ever moves down the published ladder, forced to cull at zero vase life or 75% damage | `src/farmbench/engine/flower-quality.ts:187-201` | source-verified |
| Spoilage input | `flowerCoolerSpoilageFactor(structure)` reads **condition only** (≤20 → ×1.25) | `src/farmbench/engine/infrastructure-assets.ts:1192-1196`; `crop-quality.ts:1283-1290` | source-verified |
| Failed-asset read | `flowerLotHoldingFailed` and `flowerCoolingGate` do read the linked asset's `failed` flag, but the decay path does not use them | `src/farmbench/engine/infrastructure-assets.ts:435-481`, `:558-580` | source-verified |
| Persisted result | decayed grade/turgor/damage/vase life and `storageLossPct` are written on the lot | `src/farmbench/engine/crop-quality.ts:1290-1315` | source-verified |

## Finding FC-H1 (High) — a failed cooler asset does not accelerate spoilage

The failure lifecycle drops a failed asset to condition 85 (`infrastructure-assets.ts:3247-3255`), well above `STRUCTURE_FAILED_CONDITION_PCT = 20`. `flowerCoolerSpoilageFactor` and the decay path's `holdingMode` look only at structure condition, so a cooler whose linked asset is `failed: true` still decays at the healthy rate and is treated as `'cooler'`. The advertised "failed cooler spoils stored bunches faster through `failedStorageSpoilageFactor`" is therefore dead for asset failure; only a storm-damaged structure below 20 condition triggers it.

**Fix.** Make the single service predicate (`flowerCoolingGate`/`flowerLotHoldingFailed`) the decay authority: pass `holdingMode: 'no_cooler'` and a spoilage factor > 1 when the linked asset is failed, or fold the asset failure into `flowerCoolerSpoilageFactor(structure, asset?)`. Do not duplicate the condition check.

**Regression.** Positive: with a failed linked asset (condition 85), one Night lowers the grade/vase life materially more than with a healthy asset at the same structure condition. Negative: a healthy cooler at condition 100 keeps decay at 1×.
