# Stage 7 — Catalog and tool wiring

Are the `sunflower` crop record, oilseed handling profile and the ornamental `sunflower_flowers` product actually loaded and routed, or is the bunch channel only a hypothetical label?

**Result: works (the prompt's "no flower wiring" premise is stale).**

## Probe

- Command (not executed): `bun run farmbench -- --seed 42 --scenario standard --days 365`
- Fixed seed: 42. Ledger delta: not measured.

## Evidence matrix

| Claim | Source symbol | file:line | Evidence class |
| --- | --- | --- | --- |
| `sunflower_flowers` is a first-class crop id alongside `sunflower` | `CROP_IDS` | src/farmbench/catalog/schemas.ts (via lat.md/flowers.md) | source-verified |
| Two flower ids are a closed set; oilseed sunflower is rejected as a flower | `FLOWER_CROP_IDS` / `isFlowerCropId` | src/farmbench/engine/flower-contract.ts:67-69 | source-verified |
| Florist and cull channels route both flower ids | markets.json | src/farmbench/catalog/data/markets/markets.json:100-132 | source-verified |
| `oil_crush` buys only `sunflower`, in pounds | markets.json | src/farmbench/catalog/data/markets/markets.json:133-149 | source-verified |
| Ornamental handling profile exists | grain-handling `sunflower_flowers` | src/farmbench/catalog/data/grain-handling.json:316-337 | source-verified |
| Varieties exist for ornamental sunflowers | varieties.json | src/farmbench/catalog/data/varieties/varieties.json:115-128 | source-verified |

## Trace notes

Contrary to the prompt's suspected seam, both an ornamental `sunflower_flowers` product and an `oil_crush` oil-manufacturer channel are present and routed with distinct units (bunch vs lb). What remains broken is not the wiring but the price unit of the oilseed market profile (Stage 3).
