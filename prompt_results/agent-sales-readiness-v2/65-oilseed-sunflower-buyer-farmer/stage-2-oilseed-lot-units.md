# Stage 2 — Oilseed lot units

**Stage verdict: works.** **Evidence: source-verified.**

Intent: `lat.md/crops.md#Crops and soil#Crop quality and rotation memory`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1`; fixed seed 1.
- Observed ledger delta: none obtained (Bun absent); committed proxy delta 13,948c seed 3 (**committed-artifact**) has no lot-unit detail.
- Source symbols inspected: `engine/crop-completion.ts#applyCropWorkOrderCompletion` (`:2633`), bushel-weight reads at `:1531` and `:1830`; `engine/crop-quality.ts#oilseedLbPerBushel` (`:1727-1735`) and `#isOilseedWeightLot` (`:1740-1744`); catalog `yield_ceiling` 2,200 lb/ac (`sunflower.json:59-62`).

Harvest converts biological yield to pounds/bushels via a catalog-derived 30 lb/bu basis, and the lot keeps a pounds-denominated value.
