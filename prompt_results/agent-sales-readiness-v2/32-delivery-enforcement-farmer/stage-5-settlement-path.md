# Stage 5 — Settlement path

The agent expects cash or a receivable to post only at the delivered ticket, never at the offer, and expects buyer standing to move the realized price. **Partly ready:** the lot path posts engine-priced cash and ignores caller marks, but the no-lot calculator is still a caller-priced no-op and standing remains split across two stores.

## What works

- `sellSpotLot` posts balanced cash/receivable entries and decrements inventory (`src/farmbench/tools/registry/logistics.ts:1169-1182`; `src/farmbench/engine/markets.ts#sellSpotLot`). Caller `priceCentsPerBu`, `basisCentsPerBu` and `premiumCentsPerBu` are ignored with `ignoredArgs` (`logistics.ts:885-887,1307-1311`). [[lat.md/finance#Ledger]]
- `settle_elevator` folds `counterpartyStanding` and reputation into `buyerScore` (`logistics.ts:889-901`) and reports `buyerStanding` and `buyerReputationScore` (`:1287-1291`); `get_market_standing` exposes the standing store (`src/farmbench/tools/registry/market-channels.ts:222-242`).
- `applyDeliveryWindowMisses` runs nightly (`src/farmbench/engine/market-system.ts:250,639-706`) and the deferred miss fund is charged into the next elevator sale's price (`:625-632`; `logistics.ts:902,1096,1254-1261`).

## What is broken or missing for an AI agent

- **F-04:** the no-lot branch of `settle_elevator` (`logistics.ts:811-821`) returns `{settlementCents, calculator:true}` with no ledger posting, preserving a caller-priced, notice-only seam.
- **F-05:** `counterpartySalePriceCents` (`market-system.ts:890-904`) still prices from `state.reputation`/`getReputationScore`, not `counterpartyStanding`; an enforced sale that misses a window sees no price change on the `sell_spot` quote path, and no deferred receivable is created for a spot sale, so `deferredSaleClawbackCents`/`terminalNavAssessment` in `src/farmbench/engine/scoring.ts` never apply.

## How to fix

1. Relabel the no-lot calculator `PREVIEW_ONLY` and test that cash/ledger are untouched.
2. Make `counterpartySalePriceCents` consume `counterpartyStanding` (or have miss detection call `adjustReputation`), and always emit `buyerStanding` in enforced `sell_spot` results. [[lat.md/community-welfare#Counterparty reputation]]

## Evidence

Source-verified: `logistics.ts:811-821,885-887,889-901,1169-1182,1287-1291,1307-1311`; `market-system.ts:250,625-632,890-904`; `market-channels.ts:222-242`. Fixed-seed probe unavailable (F-08). [[lat.md/marketing-channels#Direct channels]]
