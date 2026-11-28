# Stage 1 — Orientation

**Stage verdict: works.** **Evidence: source-verified.**

Intent: `lat.md/catalog-domains.md#Catalog domains#Products, markets, and finance` and `lat.md/core-primitives.md#Core primitives#Units`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1`; fixed seed 1.
- Observed ledger delta: none obtained (Bun absent). Committed proxy cash delta 13,948c seed 3 is **committed-artifact** and does not expose unit reads directly.
- Source symbols inspected: `engine/observe.ts#buildObservation` (`:2377`); `catalog/data/crops/sunflower.json:64-67` (25c/lb); `engine/markets.ts#marketPriceUnit` (`:228-240`); `engine/crop-quality.ts#oilseedLbPerBushel` (`:1727-1735`); `catalog/data/markets/markets.json:108-123` (`oil_crush`).

The crop record, oilseed handling class, 30 lb/bu basis and buyer channels are disclosed before a sale.
