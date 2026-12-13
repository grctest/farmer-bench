# Stage 2 - Lines

Are `PROCESSING_LINES` the real published yields, costs, prices and shelf-life
bands in use?

## What works

- `PROCESSING_LINES` (`src/farmbench/engine/value-added-processing.ts:56-199`)
  is the single table used by:
  - `buildProcessingLine` for capital cost, capacity, structure capacity and
    one-line-per-kind guard (`:652-760`, `ALREADY_INSTALLED` at `:667-670`,
    six-line cap `MAX_PROCESSING_LINES = 6` at `:289`, `:668-670`);
  - `processValueAddedBatch` for yield, labour minutes, energy, capacity and
    shelf life (`:734`, `790-1015`);
  - `finishedGoodPriceCentsPerKg` for the sale price (`:207-215`);
  - `get_value_added_status` to publish the profiles
    (`src/farmbench/tools/registry/value-added-processing.ts:225-240`).
- Capacity is enforced per line per day through `processedDayKey`/
  `processedTodayKgByLine` (`value-added-processing.ts:979-990`).
- Inputs are validated against `inputAliases`/`inputProductId`
  (`:722-733`), so a line cannot process an arbitrary product.

## What is broken or missing

- **Not catalog-loaded.** The lines are a TypeScript constant, not a catalog
  file with schema validation and provenance (`src/farmbench/catalog/data` has
  no processing-line rows). The prompt asks whether the published values are
  "actually loaded"; they are compiled in, and a catalog edit cannot change
  them.
- **No calibration band or provisional register entry.** `salePriceCentsPerKg`
  (8,500 cheese, 9,500 butter, 1,200 canning, 1,500 freezing, 3,000 curing,
  4,200 bouquet, ...) is marked provisional only in a comment
  (`value-added-processing.ts:48-55`); there is no entry in the calibration
  bands or source register.
- **No per-line capital maintenance.** A line is a `StructureState` with
  condition 100 and a resale value (`:700-706`); nothing wears it, so the
  capital charge is static all year.
- **Packaging shelf-life bonus is hidden.** `PACKAGED_SHELF_LIFE_BONUS_DAYS` is
  added at processing (`:891-893`) but the terms are not published in the
  status tool as a distinct field.

## How to fix

1. Move `PROCESSING_LINES` into `catalog/data/processing/lines.json` with a
   schema and provenance, and read it through a loader; keep the constant as
   the typed default.
2. Add each sale price to the provisional register and calibration bands.
3. Give processing-line structures condition wear and a repair path.
4. Publish `packagedShelfLifeBonusDays` in the status readout.
