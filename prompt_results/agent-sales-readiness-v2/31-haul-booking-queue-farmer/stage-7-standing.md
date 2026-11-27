# Stage 7 — Standing

The agent expects a missed window to lower the buyer's standing and for that lower standing to change the price the buyer pays on the next haul. **Mostly ready:** current source now averages `counterpartyStanding` into the elevator settlement score, so the standing mechanic is no longer cosmetic on this lane; it is still not mirrored into observation and the rival `state.reputation` store is not updated by a miss.

## What works

- `settle_elevator` reads `state.extendedSystems.marketSalePaths.counterpartyStanding[dest]` and averages it with `getReputationScore(state, dest)` into `buyerScore` (`src/farmbench/tools/registry/logistics.ts:889-901`), then passes it as `counterpartyScore` to `settledLotPriceCents` (`:1064-1097`) and to `applyReputationTermsToSettlement` (`:1099-1102`). This is the v1 "standing does not feed elevator terms" gap, closed.
- `buyerStanding` and `buyerReputationScore` are returned in the settlement result data (`logistics.ts:1287-1291`), and `get_market_standing` (`src/farmbench/tools/registry/market-channels.ts:222-242`) reads the standing store.
- `recordSaleReputation` (`src/farmbench/engine/reputation.ts:154-161`) is called on a clean elevator sale (`logistics.ts:1205-1209`) and on a clean contract delivery (`src/farmbench/engine/marketing-contracts.ts:1214-1216`), so good performance moves the priced reputation graph.

## What is broken or missing for an AI agent

- `deliveryWindowStandingDelta` (`direct-channels.ts:87-93`) is applied only to `counterpartyStanding` (`market-system.ts:669-672`); it never calls `adjustReputation`, so `counterpartySalePriceCents` (`market-system.ts:890-904`, used by `sell_spot`) still quotes off an unchanged reputation score.
- `buildObservation` has no standing/elevator score view (`observe.ts:1179-1249`), so the agent can only learn the delta from a settlement result or a separate `get_market_standing` call. [[lat.md/community-welfare#Counterparty reputation]]

## How to fix

1. Have `applyDeliveryWindowMisses` also call `adjustReputation` (or make `counterpartySalePriceCents` consume `counterpartyStanding`) so the standing hit reaches every sale path, not just `settle_elevator`.
2. Mirror `counterpartyStanding` and the priced `buyerScore` into `buildObservation` with an enabling link to `get_market_standing`.

## Evidence

Source-verified: `logistics.ts:889-901,1064-1102,1205-1209,1287-1291`; `market-system.ts:669-672,890-904`; `market-channels.ts:222-242`; `reputation.ts:154-161`; `direct-channels.ts:87-98`. Fixed-seed probe unavailable (F-09). [[lat.md/marketing-channels#Direct channels]]
