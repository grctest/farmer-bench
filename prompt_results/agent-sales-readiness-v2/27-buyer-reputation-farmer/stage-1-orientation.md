# Stage 1 — Orientation

The agent must see counterparty scores, terms and blacklist status before contracting. `buildObservation` now exposes a `sales.buyerStanding` slice with scores, bands and price multipliers — a clear improvement over v1 — but it does not show blacklist membership, defaults or a reputation-changing action, and the `'blacklisted'` band it displays has no sale consequence.

## What works

- `buildObservation` (`engine/observe.ts:1179-1249`) attaches the `sales` slice from `buildSalesObservationSlices` (`engine/observe-views.ts:310-377,1971`). [[lat.md/tool-catalog#Tool catalog#Observation and memory]]
- `buyerStanding.counterparties` (`observe-views.ts:689-698`) publishes `counterpartyId`, `score`, `band: reputationBand(score)`, `priceMultiplier: reputationPriceMultiplier(score)` and `enablingTool:'get_market_standing'`.
- `feeBands` (`:701-706`) publish HTA lock/basis/min-price fee bands; `saleableLots` (`:320-376`) exposes `buyerStandingMultiplier` and `netQuoteCentsPerUnit`; `get_reputation` and `get_market_standing` are live read tools (`tools/registry/community.ts`, `tools/registry/market-channels.ts:233-234`). [[lat.md/community-welfare#Community and welfare#Counterparty reputation]]
- The blacklist is readable through `get_market_standing` (`market-channels.ts:233-234`).

## What is broken or missing for an AI agent

- The observation exposes a `'blacklisted'` band but no sale gate consumes it: the band literal appears only in `reputation.ts:48,57`. (F-01)
- No `blacklisted`, `defaults` or `counterpartyAlerts` field appears in `buyerStanding`, so an agent cannot tell which buyer is banned from which channel or why. (F-06)
- No `enablingTool` points to an action that changes reputation; the only hint is `get_market_standing`. (F-06)
- `COUNTERPARTY` (`reputation.ts:18-28`) has no `'buyer'` key, while contract buyers are arbitrary channel ids, so an agent cannot reliably predict which id a new contract will use. (F-04)

## How to fix

1. Add `blacklisted`, `defaults`, `standingTrack` and `bandConsequence` to each observed counterparty, with `enablingTool` pointing to `appeal_contract_default` where applicable.
2. Add a `counterpartyAlerts()` observation source for recent defaults and blacklist entries.
3. Seed the canonical buyer ids in `createReputationState` and publish them as `COUNTERPARTY.buyer` (or a documented list).

## Evidence

`observe.ts:1179-1249`; `observe-views.ts:310-377,689-706,1971`; `reputation.ts:18-28,48-58,258-266`; `market-channels.ts:233-234`. Fixed-seed probe unavailable (EIO); no runtime observation payload captured.
