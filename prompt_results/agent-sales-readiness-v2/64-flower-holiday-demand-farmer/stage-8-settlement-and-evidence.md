# Stage 8 — Settlement and evidence

**Stage verdict: proxy-only evidence.** **Evidence: committed-artifact / runtime-probed (blocked).**

Intent: `lat.md/validity.md#Validity#Exploits, metamorphic, and counterfactual`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1`; fixed seed 1.
- Observed ledger delta: no fresh delta (Bun unavailable; Node aborts on `bun:` imports). **Committed artifact:** lens `64-flower-holiday-demand-farmer`, seed 3, metric `cash`, delta **4,946c**, `pass: true` — a **priced proxy** (`runner/lifecycle-drivers-environmental.ts:1505-1512`; `proxyLens` at `:1453-1456`), not a pulse-day `sell_direct` dispatch.
- Source symbols inspected: `engine/markets.ts#seasonalMarketFactor` (`:433`), `#stepMarketPrices` (`:460`), `#marketPrice` (`:537`); `engine/direct-channels.ts:115`; `engine/market-sale-paths.ts#settledLotPriceCents` (`:205-290`); `engine/value-added-processing.ts:836-863`.

Pulse, capacity and spoilage mechanics reach cash/NAV in source, but no genuine fixed-seed holiday sale proof is committed (F-04) and the environment cannot produce one here (F-05).
