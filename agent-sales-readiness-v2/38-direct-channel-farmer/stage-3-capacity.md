# Stage 3 — Capacity

Daily channel capacity must cap sales and reject over-capacity attempts with an actionable code. Current source enforces a per-channel/per-crop daily cap.

## What works

- `directCapacityRemaining(dailyCapacityUnits, soldToday)` returns `max(0, capacity − soldToday)` with finite/positive validation (`src/farmbench/engine/direct-channels.ts:46-57`).
- `sell_direct` resolves `sameDay` from `directSalesDay`/`directSalesYearIndex` (`src/farmbench/tools/registry/market-channels.ts:394-398`), computes `soldToday` for the `${channelId}:${crop}` key (`:399-397`), and rejects when `directCapacityRemaining(capacity, soldToday) < quantity − 1e-9` with code `CAPACITY_EXCEEDED` and `requested`/`remaining` data (`:400-413`). [[lat.md/tool-catalog#Tool catalog#Markets and logistics]]
- After a successful sale, `directSales` is incremented and `remainingCapacity` is returned (`:510-514,538-540,649-653,680-684`), so the cap is observable in the mutation result.
- The cap comes from catalog `daily_capacity_units` (`catalog/data/markets/markets.json:69,94`), which is loaded and validated by `loadMarketCatalog` (`src/farmbench/catalog/markets.ts:13,29`). [[lat.md/catalog-domains#Catalog domains]]

## What is broken or missing for an AI agent

- Remaining capacity is only visible *after* a successful sale or in the rejection; there is no read tool that reports it before the attempt (stage 1).
- The cap is per day and per `${channelId}:${crop}`; an agent that splits a large order across crops or channels can exceed the intuitive "daily channel cap", and the result data does not explain the scoping.
- `CAPACITY_EXCEEDED` is a domain rejection mapped to `rejected` status (`src/farmbench/tools/tool-codes.ts` domain codes), but it carries no `enablingTool` or "next allowed day" hint for recovery.

## How to fix

1. Expose `remainingCapacity` and the cap scope in `get_market_channels`/`get_market_standing` (stage 1).
2. Add `resetsOnDay`/`scope` to the `CAPACITY_EXCEEDED` data and a recovery hint.
3. Add a seeded test that a second sale on the same day is rejected at the published cap. [[lat.md/tool-domains#Tool domains#Result codes]]

## Evidence

`direct-channels.ts:46-57`; `market-channels.ts:394-413,510-514,538-540,649-653,680-684`; `catalog/data/markets/markets.json:69,94`; `catalog/markets.ts:13,29`. Source-verified; no probe result. [[lat.md/marketing-channels#Marketing channels#Direct channels]]
