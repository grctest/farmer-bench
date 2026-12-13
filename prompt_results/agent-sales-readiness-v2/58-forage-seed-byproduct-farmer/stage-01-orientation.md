# Stage 1 - Orientation: forage lots, storage, RFV results and sale tools

## Intended

The observation should show hay lots, storage bands, RFV results and the sale tool before the agent acts.

## Source

- `buildObservation` (`observe.ts`) projects a `forage` block (`observe.ts:531-548`): eligible crops, `storageBands` from `FORAGE_STORAGE` (`forage-constants.ts:7-12`), active fields, early-cut premium, `priceFactorNow`, `cutWindow` from a 3-day weather forecast, `enablingTool: 'manage_forage'`.
- `observation.profitOpportunities` keeps `sell_forage_byproduct` persona-critical (`observe.ts:103-118`), mapping to `sell_forage` (`profit-opportunities.ts:363-366`).
- Combustion-risk readouts are projected from forage lots (`observe-views.ts:768-785`).
- Individual lots with `testedRfv` are **not** in the observation; `manage_forage` action `status` reports `testedRfv` per lot (`registry-work-order-forage.ts:310`).

## Assessment

Mostly works: storage bands, cut window and the sale hint are visible. RFV results are only visible through `manage_forage` status, not the default observation (F3, low). Fix: project the current lots (`lotId`, `inventoryLotId`, `quantityKg`, `testedRfv`, `storageId`) into the forage block.

Runtime: not re-probed.
