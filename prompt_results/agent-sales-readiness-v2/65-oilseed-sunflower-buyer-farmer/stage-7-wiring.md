# Stage 7 - Catalog and tool wiring

Are the `sunflower` crop record, oilseed handling profile and the ornamental
`sunflower_flowers` product actually loaded and routed, or is the bunch channel only a
hypothetical label?

- Probe command (intended): `bun run farmbench smoke --seed 1`, then `get_crop_guide` for both crops and `get_market_channels`.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (source-only).

## Source symbols inspected

- `src/farmbench/catalog/data/crops/sunflower.json`, `sunflower_flowers.json`.
- `src/farmbench/catalog/data/grain-handling.json:226-245` (oilseed) and
  :316-337 (ornamental).
- `src/farmbench/catalog/data/markets/markets.json` - `oil_crush`, `florist_direct`,
  `flower_cull`.
- `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` - sunflower_oil
  :849-873, florist :998-1032.
- `src/farmbench/tools/registry.ts:82, :171`; `markets-specialty.ts#specialtyMarketToolEntries` :368.

## Verdict: works

- Both crop records load: `sunflower` (oilseed, 25c/lb, 2,200 lb/ac ceiling) and
  `sunflower_flowers` (ornamental, bunch unit).
- Both handling profiles exist: sunflower is `oilseed` with a 28-32 lb/bu band;
  sunflower_flowers is ornamental with a non-grain moisture kind and cool-water notes.
- The market channels route both products: `oil_crush` for sunflower pounds,
  `florist_direct`/`flower_cull` for the ornamental bunches.
- The specialty terms include `sunflower_oil` and the recurring florist programme, and the
  specialty tools are spread into the registry.

Caveat: `sunflower_oil` publishes no `allowedCropIds` (`specialty-contracts.ts:849-873`),
so the crop-scope check is a no-op for it and only the seed-SKU identity gate stops a
non-sunflower lot (F65-04).

Findings: F65-04.
