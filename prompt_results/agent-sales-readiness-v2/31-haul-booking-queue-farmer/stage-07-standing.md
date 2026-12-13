# Stage 7 - Standing

**Question:** does `deliveryWindowStandingDelta` feed buyer terms the agent can observe next season?

**Answer:** it feeds terms, but under several different keys and scores, so the miss may not move the standing the agent prices against.

## What works (source-verified)

- `deliveryWindowStandingDelta(daysLate)` is `+2` for on-time and `-min(15, 5 + ceil(daysLate))` otherwise (`src/farmbench/engine/direct-channels.ts:199-205`). The Night miss path writes `clampStanding(current + delta)` into `counterpartyStanding` (`src/farmbench/engine/market-system.ts:1043-1059`, `:1125-1132`).
- That standing is persisted on `extendedSystems.marketSalePaths.counterpartyStanding` (`src/farmbench/engine/state/types.ts:314`), so it survives into a later year of a multi-year run.
- It is observable through `get_market_standing` (`src/farmbench/tools/registry/market-channels.ts:440-462`), the observation buyer-standing slice (`src/farmbench/engine/observe-views.ts:1305-1322`, `:1560-1585`) and the matrix basis (`src/farmbench/tools/registry/logistics.ts:362-391`, `:507-518`).
- It is priced: the raw standing moves basis at 2 c/bu per point over 70 (`logistics.ts:354-391`), and `getBuyerStanding` blends it with reputation and scales by regulator compliance (`src/farmbench/engine/buyer-standing.ts:104-155`).

## What is broken or missing for an agent

### G31-05 - Standing is split across keys and scores

A miss is written under `item.rankedBuyerId ?? item.productId ?? 'elevator'` (`market-system.ts:1049`, `:1073`). A haul booked through the ranking carries `spot_elevator`; a plain `schedule_delivery` carries `elevator`. But:

- `sellSpotLot`'s final quote prices against `COUNTERPARTY.elevator` = `'elevator'` (`src/farmbench/engine/markets.ts:852-875`, `:1013-1025`), and `buyerStandingKey` only folds `'elevator-staff'` into `'elevator'` (`buyer-standing.ts:33-37`).
- `settle_elevator` prices against the destination id (`logistics.ts:1553`), records the sale there (`:1945`), then applies a second terms multiplier (`:1808-1811`).
- The matrix basis reads raw delivery standing (`logistics.ts:368`, `:507-518`), while `getBuyerStanding` averages it with reputation (`buyer-standing.ts:113-123`).

**Why it matters:** a miss at `spot_elevator` lowers basis on `spot_elevator`, but the anti-mint quote and the elevator buyer contact read `'elevator'`; a miss at `'elevator'` moves the contact standing but not the ranked-channel basis. The same sale mixes a raw score (basis), a blended score (price), and a second terms multiplier. The agent cannot tell from `get_market_standing` which key the next quote will use.

### G31-09 - The on-time bonus is unreachable on the elevator path

`deliveryWindowStandingDelta(0)` returns `+2`, but the only elevator caller passes `daysLate` from a miss (always >= 1) (`market-system.ts:1058`). No on-time elevator delivery raises standing. (The co-op patronage path calls it with `daysLate = 0`, but that is not a delivery - see prompt 37.)

**Fix:** resolve one standing key per buyer for miss, ranking, quote, block, record and negotiation (map the elevator channel to `COUNTERPARTY.elevator`, or pass the actual buyer id into `spotQuoteForLot`); use one score (raw or blended) consistently; and either credit on-time deliveries or document that only misses move standing.

## Evidence

- Source symbols: `deliveryWindowStandingDelta`, `getBuyerStanding`, `buyerStandingKey`, `deriveBuyerTerms`, `applyReputationTermsToSettlement`.
- Live-caller chain: Night miss (`market-system.ts:1026-1134`) -> `counterpartyStanding` -> `deriveBuyerTerms` (`logistics.ts:362-391`) and `getBuyerStanding` (`buyer-standing.ts:104-155`) -> `settle_elevator` price (`logistics.ts:1808-1811`).
- No dispatcher probe was run.
