# Stage 1 — Orientation

**Stage verdict: works.** **Evidence: source-verified.**

Intent: `lat.md/events-markets.md#Markets and risks#Markets and prices`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1`; fixed seed 1.
- Observed ledger delta: none obtained (Bun absent). Committed proxy cash delta 4,946c seed 3 is **committed-artifact**, not a pulse-day sale.
- Source symbols inspected: `engine/observe.ts#buildObservation` (`:2377`); `engine/markets.ts#marketPrice` (`:537`), `#marketPriceUnit` (`:228-240`), `#seasonalMarketFactor` (`:433`); `tools/registry/observe.ts` market-price read; `tools/registry/market-channels.ts#sell_direct` (`:335`).

The price path, current close and flower pulse days are observable before a sale. Provenance of the quote is not surfaced (F-01).
