# Stage 1 — Orientation

**Stage verdict: works.** `buildObservation` and the market reads expose the entities an agent needs. **Evidence: source-verified.**

Intent: `lat.md/flowers.md#Catalog identity and units` and `lat.md/flowers.md#Quality, storage, and postharvest`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1`; fixed seed 1.
- Observed ledger delta: none obtained — `bun` absent in this environment (see [findings](findings-and-fixes.md#F-07)); committed proxy delta for lens 61 is 5,946c cash on seed 3, **committed-artifact**, not a dispatcher sale.
- Source symbols inspected: `engine/observe.ts#buildObservation` (`:2377`); `engine/markets.ts#MARKET_PRICE_UNITS` (`:216-219`) and `#marketPriceUnit` (`:228-240`) publish a `bunch` quote unit for flower ids; `tools/registry/market-channels.ts#marketChannelsToolEntries` (`:335` `sell_direct`); `engine/value-added-processing.ts#PROCESSING_LINES` (`:44-185`).
- `tools/input-schema-fallbacks.ts:258` spreads `IGNORED_SALE_PRICE_ARGS` so caller marks are echoed, not applied.

The observation surface names graded lots and processing lines; the gap is at the dispatcher sale name (F-01), not at orientation.
