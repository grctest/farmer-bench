# Stage 7 — Sale and profit

**Verdict:** Sale mechanics are exposed and settle once; the persona's economic thesis is **not verifiable** because information costs have no priced yield/NAV seam and trials pay no in-season estimate (F08-01, F08-02).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Harvest + spot/direct/contract sale | `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `market-channels.ts#marketChannelsToolEntries` | source-verified | pass |
| One-time cash/receivable/inventory | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `ledger.ts#postLedgerEntry` | source-verified | pass |
| NAV includes crop/inventory | `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun` | source-verified | pass |
| Information spend → yield/NAV | no `sensorNoiseMultiplier`/`subscriptionNoiseMultiplier` consumer in `ledger.ts`/`scoring.ts` | source-verified | **F08-02** |
| Trial usable in-year | year-boundary result gate | source-verified | **F08-01** |

## Complete trace

- **Exposed:** `sell_spot`, `sell_direct`, `sign_marketing_contract` each have one registry entry.
- **Reachable:** sale requires graded/delivered lot, buyer standing and no lien; lien/withdrawal gates enforced at outlets.
- **Executed:** price derives from state/catalog, not caller price; cash/receivable and inventory post through shared helpers.
- **Effective:** inventory falls and cash/receivable rises exactly once; all outlets consume the same grade/withdrawal truth.
- **Observable/recoverable:** status tools and `get_profit_levers` disclose prerequisites; rejections specific and non-destructive.
- **Settled/durable:** invariants hold across tick/year; NAV includes remaining inventory and cash.
- **Repeatable/economical:** mechanically repeatable, but **persona profitability is not established** — no source path converts observation precision into yield or price, and the trial estimate is unavailable in-horizon. No fixed-seed run was performed, so no cash delta is claimed.
- **Finding links:** F08-01, F08-02.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/strip-trials.ts#stripTrialAlerts`, `src/farmbench/engine/strip-trials.ts#stripTrialYearReady`, `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`, `src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier`. Historical stage analysis above is retained; no runtime probe was run.
