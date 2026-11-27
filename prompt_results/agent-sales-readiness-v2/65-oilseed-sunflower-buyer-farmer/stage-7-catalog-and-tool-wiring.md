# Stage 7 — Catalog and tool wiring

Intent: the `sunflower` crop record, oilseed handling profile and ornamental `sunflower_flowers` product must be loaded and routed (`lat.md/catalog-domains#Products, markets, and finance`, `lat.md/tool-catalog#Crop and animal expansion`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1`, five attempts, seed 1. **Observed ledger delta:** none observable (injected `EIO`). Direct catalog reads and caller chains below.

**Source symbols inspected:** `CROP_IDS`/`FLOWER_CROP_IDS` (`catalog/schemas.ts:50,66`), `catalog/data/crops/sunflower.json`, `sunflower_flowers.json`, `catalog/data/markets/markets.json`, `catalog/data/grain-handling.json`, `RMA_CROP_PROFILES.sunflower` (`engine/calibrated-finance.ts:179-182`), `specialty-contracts.ts:785-808` (`sunflower_oil` programme).

- Both crop ids exist and are validated: `CROP_IDS` includes `sunflower` (`schemas.ts:50`), `FLOWER_CROP_IDS` includes `sunflower_flowers` (`schemas.ts:66`); `isFlowerCropId` rejects the oilseed id (`flower-contract.ts:67-69`). The prompt's suspected "no `sunflower_flowers` product" is **false**.
- Channels `oil_crush`, `florist_direct`, `flower_cull` are loaded with consistent units; `sunflower_oil` is a real specialty programme (`specialty-contracts.ts:785-808`) with a 120c/bu premium on the 30 lb/bu basis.
- `RMA_CROP_PROFILES.sunflower` uses 750c/bu = 25c/lb × 30 (`calibrated-finance.ts:174-182`), which **conflicts** with `DEFAULT_PRICE_PROFILES.sunflower = 2,000c/bu` (`markets.ts:280-284`). Two price authorities for the same crop will drift (F-03, Medium).

**Verdict:** `works` for wiring; `mint defect` for conflicting price tables (F-01) and unit omission (F-02).

**Findings:** F-01, F-02, F-03.
