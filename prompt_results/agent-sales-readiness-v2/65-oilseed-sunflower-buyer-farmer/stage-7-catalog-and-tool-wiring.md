# Stage 7 — Catalog and tool wiring

**Stage verdict: works.** **Evidence: source-verified.**

Intent: `lat.md/tool-catalog.md#Crop and animal expansion`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1`; fixed seed 1.
- Observed ledger delta: none obtained (Bun absent); committed proxy delta 13,948c seed 3 (**committed-artifact**) uses a proxy lot rather than a catalog `sunflower` lb sale.
- Source symbols inspected: `catalog/schemas.ts` crop ids include both `sunflower` and `sunflower_flowers`; `catalog/data/crops/sunflower.json:64-67` (25c/lb); `catalog/data/markets/markets.json:91-123`; `tools/registry/market-channels.ts#marketChannelsToolEntries` (`:335`); `engine/market-system.ts` nightly price stepping (`createMarketSystem` at `:198`).

Both crop records are loaded and routed; the remaining issue is quote provenance/calibration (F-01, F-02).
