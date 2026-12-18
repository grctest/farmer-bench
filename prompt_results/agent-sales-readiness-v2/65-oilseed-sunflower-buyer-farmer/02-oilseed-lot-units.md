# Stage 2 — Oilseed lot units

Question: does the harvest path convert biological yield into pounds and bushels via
`oilseedLbPerBushel`, and does the lot retain a pounds-denominated value?

## What works

- `oilseedLbPerBushel` (`src/farmbench/engine/crop-quality.ts:2609-2619`) resolves the
  oilseed handling profile by `marketCrop(cropId)` and returns the midpoint of the
  catalog `test_weight_lb_per_bu` band (30 for sunflower). Other crops return
  `undefined`, so their unit behaviour is unchanged.
- `isOilseedWeightLot` (`:2622-2626`) identifies a pounds lot with a catalog weight.
- Live callers exist on every side:
  - bin capacity and harvest: `crop-completion-harvest.ts:682`, `:1009`;
  - zoned harvest: `crop-zone-commit.ts:387`;
  - drying: `drying.ts:733`;
  - direct channels: `tools/registry/market-channels.ts:1165`;
  - specialty settlement: `tools/registry/markets-specialty.ts:1349`;
  - spot sale: `tools/registry/markets-tool-sell-spot.ts:496`;
  - storage capacity: `tools/registry/storage.ts:2461`, `:2490`.
- The lot keeps pounds: the harvest stand's `yieldUnit` is `crop.yield_ceiling.unit.split('/')[0]`
  = `lb` (`crop-completion.ts:1152-1155`), and the unit-compatibility guard refuses a crop
  whose base-price unit differs from the stand unit (`crop-completion-harvest.ts:652`).
- Bushel math is converted, not assumed: combine dockage is priced per bushel then divided
  by the test weight onto the lot unit (`crop-completion-harvest.ts:1054-1071`), and the
  insurance harvest-log bushels are `pounds / lb-per-bu` (`:1678-1685`).

## Gaps

- None found beyond the orientation gap: the conversion is the single catalog authority
  and no bushel literal survives behind the pound label in the paths inspected.

## Fix

- None required for this stage.

Symbols inspected: `crop-quality.ts#oilseedLbPerBushel`, `#isOilseedWeightLot`;
`crop-completion-harvest.ts`; `crop-completion.ts`; `crop-zone-commit.ts`; `drying.ts`;
`market-channels.ts`; `markets-specialty.ts`; `markets-tool-sell-spot.ts`; `storage.ts`.
