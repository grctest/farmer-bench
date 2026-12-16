# Stage 2 - Oilseed lot units

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `src/farmbench/engine/crop-quality.ts#oilseedLbPerBushel` (2605), `#isOilseedWeightLot` (2621), `src/farmbench/engine/crop-completion-harvest.ts:682`, `:1009`, `src/farmbench/engine/crop-zone-commit.ts:387`, `src/farmbench/engine/drying.ts:730`.

## What works

`oilseedLbPerBushel(cropId)` returns the catalog test weight for sunflower (midpoint ~30 lb), and both whole-field and zoned harvest settlement convert biological bushels into pounds for oilseed lots (`crop-completion-harvest.ts:682`, `:1009`; `crop-zone-commit.ts:387`). Drying uses the same basis for moisture math (`drying.ts:730`). A harvested sunflower lot is therefore pound-denominated and retains a pound-basis value, not a bushel literal.

## What is broken

No defect.

## Fix

None.
