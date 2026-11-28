# Stage 8 — Settlement and evidence

**Stage verdict: proxy-only evidence.** **Evidence: committed-artifact / runtime-probed (blocked).**

Intent: `lat.md/validity.md#Validity#Exploits, metamorphic, and counterfactual`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1`; fixed seed 1.
- Observed ledger delta: no fresh delta (Bun unavailable; Node aborts on `bun:` imports). **Committed artifact:** lens `65-oilseed-sunflower-buyer-farmer`, seed 3, metric `cash`, delta **13,948c**, `pass: true` — a **priced proxy** (`runner/lifecycle-drivers-environmental.ts:1513-1520`; `proxyLens` at `:1453-1456`), not an `oil_crush` pounds dispatch.
- Source symbols inspected: `engine/market-sale-paths.ts#settledLotPriceCents` (`:205-290`); `tools/registry/market-channels.ts:898-907`; `engine/markets.ts:280-284`; `engine/calibrated-finance.ts:179-182`.

The unit-safe cash path works in source, but no genuine fixed-seed oil-buyer sale proof is committed (F-03) and the environment cannot produce one here (F-04).
