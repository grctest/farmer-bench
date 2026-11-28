# Stage 8 — Settlement and evidence

**Stage verdict: proxy-only evidence.** **Evidence: committed-artifact / runtime-probed (blocked).**

Intent: `lat.md/validity.md#Validity#Exploits, metamorphic, and counterfactual`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1`; fixed seed 1.
- Observed ledger delta: no fresh delta — Bun unavailable, Node 26 aborts on `bun:` imports (`ERR_UNSUPPORTED_ESM_URL_SCHEME`). **Committed artifact:** `docs/reference/scripted-year-baseline.json` records lens `61-flower-bouquet-value-added-farmer`, seed 3, metric `cash`, delta **5,946c**, `pass: true` — a **priced proxy** seam (`runner/lifecycle-drivers-environmental.ts:1481-1488`, `proxyLens` at `:1453-1456`), not a real bouquet sale dispatch.
- Source symbols inspected: `engine/market-sale-paths.ts#settledLotPriceCents` (`:205-290`); `tools/registry/markets.ts:181-206` (cash + inventory debit); `engine/value-added-processing.ts:836-863` (write-down ledger).

The cash path is functional in source, but no genuine fixed-seed dispatcher sale proof exists (F-05) and the environment cannot produce one here (F-07).
