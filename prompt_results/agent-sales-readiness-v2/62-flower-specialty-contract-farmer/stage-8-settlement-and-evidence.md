# Stage 8 — Settlement and evidence

**Stage verdict: proxy-only evidence.** **Evidence: committed-artifact / runtime-probed (blocked).**

Intent: `lat.md/validity.md#Validity#Exploits, metamorphic, and counterfactual`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1`; fixed seed 1.
- Observed ledger delta: no fresh delta (Bun unavailable; Node aborts on `bun:` imports). **Committed artifact:** lens `62-flower-specialty-contract-farmer`, seed 3, metric `cash`, delta **11,948c**, `pass: true` — a **priced proxy** (`runner/lifecycle-drivers-environmental.ts:1489-1496`; `proxyLens` at `:1453-1456`), not a filed-contract dispatch.
- Source symbols inspected: `tools/registry/markets-specialty.ts:1348-1410` (settlement + shortfall), `engine/specialty-contracts.ts#contractSettlementCents` (`:169`), `#identityPreservedSettlementCents` (`:323`), `engine/market-sale-paths.ts#settledLotPriceCents` (`:205-290`).

Real cash wiring exists in source, but no genuine fixed-seed contract settlement proof is committed (F-04) and the environment cannot produce one here (F-05).
