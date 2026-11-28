# Stage 8 — Settlement and evidence

**Stage verdict: proxy-only evidence.** **Evidence: committed-artifact / runtime-probed (blocked).**

Intent: `lat.md/validity.md#Validity#Exploits, metamorphic, and counterfactual`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1`; fixed seed 1.
- Observed ledger delta: no fresh delta (Bun unavailable; Node aborts on `bun:` imports). **Committed artifact:** lens `63-flower-grade-premium-farmer`, seed 3, metric `cash`, delta **8,947c**, `pass: true` — a **priced proxy** (`runner/lifecycle-drivers-environmental.ts:1497-1504`; `proxyLens` at `:1453-1456`), not a grade-split sale.
- Source symbols inspected: `engine/market-sale-paths.ts#settledLotPriceCents` (`:205-290`), `#qualityAdjustedPriceCents` (`:158-166`); `engine/grade-discounts.ts:61-64`; `tools/registry/market-channels.ts:928`.

Grade and standing reach cash in source, but no genuine fixed-seed grade-split proof is committed (F-04) and the environment cannot produce one here (F-05).
