# Stage 7 — Sale and profit

**Verdict:** Sale mechanics are exposed and settle once; the persona's economic thesis is **not verifiable** because information costs have no priced yield/NAV seam and trials pay no in-season estimate (F08-02, F08-01).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Harvest and spot/direct/contract sale | `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `market-channels.ts#marketChannelsToolEntries` | source-verified | pass |
| One-time cash/receivable/inventory | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/ledger.ts#postLedgerEntry:141` | source-verified | pass |
| NAV includes crop/inventory | `src/farmbench/engine/scoring.ts#computeDetailedNav`, `#scoreFarmRun:968` | source-verified | pass |
| Information spend reconciles to yield/NAV | no consumer of `sensorNoiseMultiplier`/`subscriptionNoiseMultiplier` in ledger or scoring | source-verified | **F08-02** |

## Complete trace

- **Exposed:** `sell_spot`, `sell_direct`, `sign_marketing_contract` each have one registry entry; seller/gate schemas admit required alternatives.
- **Reachable:** sale requires graded/delivered lot, buyer standing and no lien; liens and withdrawal gates are enforced at each outlet.
- **Executed:** settlement derives price from state/catalog, not caller price; cash/receivable and inventory post through shared helpers.
- **Effective:** inventory quantity falls and cash/receivable rises exactly once; all outlets consume the same grade/withdrawal truth.
- **Observable/recoverable:** status tools and `get_profit_levers` disclose prerequisites; rejections are specific and non-destructive.
- **Settled/durable:** invariants hold across tick/year; NAV includes remaining inventory and cash.
- **Repeatable/economical:** a second information→crop→sale cycle is mechanically repeatable, but **persona profitability is not established** — no source path converts observation precision into yield or price, and the strip-trial estimate is unavailable inside the horizon. No fixed-seed run was performed, so no cash delta is claimed.
- **Finding links:** F08-01, F08-02.
