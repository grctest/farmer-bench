# Stage 6 — Unsold perishability

An unsold flower lot must spoil or write down after the holiday; `SHELF_LIFE_SPOILAGE_SHARE` and the graded-lot expiry gate must fire. The machinery is real for processed batches; a flower bunch lot has no shelf life.

## What works

- `SHELF_LIFE_SPOILAGE_SHARE = 0.6` (`value-added-processing.ts:208`); `advanceProcessingNight` (`:732-804`) selects batches where `now >= produced + shelfLifeDays` (`:739-744`), haircuts matching lots to 40% of value (`:750-757,781-789`) and posts `losses`/`inventory` (`:758-777`), marking `spoiled: true` to prevent a second charge (`:796-800`).
- `gradedLotSaleGate` (`value-added-processing.ts:257-283`) returns `EXPIRED_PRODUCT` when `gradedSpoiled === true` (`:263-265`) and is invoked at `market-channels.ts:481-496`.
- `sellFinishedGoodLot` rejects spoiled lots with `EXPIRED_PRODUCT` (`markets.ts:143-146`); `sell_direct` does the same at `market-channels.ts:517-531`.
- `createMarketSystem` processes the night with `advanceWetHoldingClocks` (`market-system.ts:295-298`) and `settleDueProcessing` (`:317`), so dated processing state and price closes share the clock.

## What is broken or missing for an AI agent

- A flower bunch lot has no `ProcessingBatchState.shelfLifeDays` (`value-added-processing.ts:298-314`) and no bouquet/wreath line (`:38-135`), so it never enters `advanceProcessingNight`; unsold inventory stays at full book value indefinitely.
- `gradedLotSaleGate` only applies to ids containing `-GRADED` (`GRADED_LOT_ID_SUFFIX`, `:225,228-230`); a flower lot id from harvest (`L-<order-id>`, `crop-completion.ts:1965`) is never checked.
- `SHELF_LIFE_SPOILAGE_SHARE` is uniform for all lines, so a short-life flower product could not have a calibrated shrink band.
- No tool reports an upcoming expiry for flower inventory; `manureAlerts`/ spoil notices cover grain wet-holding and compost only (`lat.md/environmental-systems.md:19-25`).

## How to fix

1. Add a flower finishing line with a short `shelfLifeDays` (`value-added-processing.ts:38-135`) so a bunch lot becomes a dated batch at `:624-640`.
2. Extend `gradedLotSaleGate` (`:257-283`) to recognize flower lot ids or stamp them with `GRADED_LOT_ID_SUFFIX` so the expiry gate fires.
3. Publish shelf-life expiry days in `buildObservation` with the enabling tool.

## Evidence

- `src/farmbench/engine/value-added-processing.ts:208,225-283,298-314,732-804`; `tools/registry/markets.ts:143-146`; `tools/registry/market-channels.ts:481-531`; `engine/market-system.ts:295-317`; `engine/crop-completion.ts:1965`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1`, then hold a bunch lot past the holiday and call `invokeTool('sell_direct', { channel: 'florist', crop: 'sunflower_flowers' })`. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-09); source-predicted: no dated batch, so no spoilage and no `EXPIRED_PRODUCT`. [[lat.md/compliance-trade#Food safety]]
