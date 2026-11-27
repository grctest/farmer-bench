# Stage 2 — Oilseed lot units

Intent: harvest must convert biological yield into pounds/bushels via `oilseedLbPerBushel` and retain a pounds-denominated value (`lat.md/crops#Crops and soil#Crop quality and rotation memory`, `lat.md/core-primitives#Units`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1`, five attempts, seed 1. **Observed ledger delta:** none observable (injected `EIO`). Source-verified below.

**Source symbols inspected:** `oilseedLbPerBushel` (`engine/crop-quality.ts:1726-1735`; callers `crop-completion.ts:1531,1830`, `drying.ts:381`, `market-channels.ts:902`, `markets-specialty.ts:1354`, `markets-tool-sell-spot.ts:401`, `storage.ts:1589,1618`), `isOilseedWeightLot` (`:1738-1743`), `applyCropWorkOrderCompletion` (`engine/crop-completion.ts:2633`; callers `scheduler/index.ts:2228`, `coop-system.ts:761`, `machinery.ts:2719`).

- `oilseedLbPerBushel('sunflower')` resolves the catalog grain-handling profile with `handling_class === 'oilseed'` and returns `(28 + 32)/2 = 30`. It has seven production callers, so the conversion is live, not a dead helper.
- Harvest completion (`crop-completion.ts:1531,1830`) uses the bushel weight to book oilseed lots; `drying.ts:378-396` normalizes a pounds lot to bushel-equivalent for the canonical nightly shrink curve and converts the loss back to pounds.
- `isOilseedWeightLot` is true for `unit === 'lb'` with a published weight basis, which gates the oil-buyer conversion (`market-channels.ts:898-903`) and specialty IP premium division (`markets-specialty.ts:1353-1364`).

**Verdict:** `works` — pounds lots are real and the conversion has live callers.

**Findings:** none functional; the conversion's *price* consequence is F-01.
