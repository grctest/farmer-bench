# Stage 1 - Orientation

Question: does `buildObservation` surface parcels, structures, growing crops and any sale tool before a decision?

## What works

- `buildObservation` publishes `assetSales` with owned parcels (`parcelId`, `acres`, `quoteCents`, `basisCents`, `netCashCents`, `enablingTool: sell_land`) and structures (`id`, `resaleValueCents`, `condition`, `enablingTool`) (`src/farmbench/engine/observe-views.ts:1405-1455`).
- Growing crops are visible through field/stand observation and through the land-sale rejection payload (`standStage`, `clearedStands`), so an agent can see what blocks a sale.
- `get_structure_status` (`src/farmbench/tools/registry/infrastructure.ts:448-450`) gives per-structure condition/service state, and `get_lease_status` covers parcels.

## What is broken or missing

- The structures slice names `enablingTool: 'get_structure_status'` - a read-only tool - rather than the actual sale tool `sell_structure`. An agent following the enabling tool cannot sell. See FB-51-01.
- The parcel slice truncates to `SALES_SLICE_LIMIT` after sorting; with many parcels, some sale candidates are not shown (bounded observation is by design, but worth noting).

## Fix

Set `enablingTool: 'sell_structure'` for the structures slice (optionally listing the status tool separately).
