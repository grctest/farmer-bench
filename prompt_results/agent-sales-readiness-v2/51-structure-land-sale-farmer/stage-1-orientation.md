# Stage 1 - Orientation

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (parcel rows ~1864), `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/registry/structures.ts#structuresToolEntries`, `src/farmbench/tools/registry/leases.ts#leasesToolEntries`.

## What works

- Field/parcel observations expose parcels with tenure, acres, rent and market value, plus the parcel sale quote: `parcelSaleNetCashCents(quote)` with `enablingTool: 'sell_land'` (`observe-views.ts:1864-1866`).
- Structures are visible through the structure records and the `sell_structure` entry, which is also listed as a profit opportunity (`profit-opportunities.ts:348-350`, `:471`).
- Growing crops are visible on the field observation (stand, stage, valuation kind), so an agent can see the block before attempting a sale.

## What is broken

Nothing at the orientation stage. The observation shows the net quote but not the growing-crop block; the block is only discovered by calling `sell_land`.

## Fix

Optionally publish `blockedByCropStand` beside the parcel sale quote so the refusal is visible before the call.
