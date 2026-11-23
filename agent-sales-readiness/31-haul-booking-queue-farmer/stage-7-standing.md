# Stage 7 — Standing

`deliveryWindowStandingDelta` is wired into `applyDeliveryWindowMisses` and its output is observable through `get_market_standing`, but it writes `extendedSystems.marketSalePaths.counterpartyStanding` — a field the **elevator settlement price never reads**. `settle_elevator` prices off `getReputationScore`, a separate `state.reputation` score. So a missed window lowers a buyer's standing for direct/forward channels (out of this persona's scope) but does not change the buyer terms the haul-grain agent sees next season. [[lat.md/marketing-channels#Direct channels]] [[lat.md/events-markets#Markets and prices]]

## What works

- `deliveryWindowStandingDelta` (`src/farmbench/engine/direct-channels.ts:87-93`) returns `+2` on time and `-(5 + ceil(daysLate))` capped at −15; `clampStanding` (`:96-98`) bounds 0..100. It has live callers in `applyDeliveryWindowMisses` (`src/farmbench/engine/market-system.ts:12,599-601`) and in the spot-sale late path (`src/farmbench/tools/registry/markets.ts:12,636-649`).
- The resulting `counterpartyStanding` is readable: `get_market_standing` (`src/farmbench/tools/registry/market-channels.ts:184-203`, `phase:'*'`) returns it verbatim, and the type is published at `src/farmbench/engine/state/types.ts:290`.
- It really does price **direct** and **forward** channels: `directPremiumPct`/`directSalePriceCents` (`direct-channels.ts:23-43`) scale the premium by standing and are used by `sell_direct` (`market-channels.ts:16,518`); `marketing-contracts.ts:596,873` reads `counterpartyStanding` for forward terms; livestock sales read it at `src/farmbench/tools/livestock/registry-livestock-sales.ts:285`. [[lat.md/marketing-channels#Direct channels]]
- Reputation itself is priced and observable: `getReputationScore` → `reputationPriceMultiplier` (`src/farmbench/engine/reputation.ts:61-64,95-100`) feeds `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:123-130`), and `Observation.reputation` exposes scores/bands (`src/farmbench/engine/observe.ts:518-523`). `recordSaleReputation` raises the buyer score on each settlement (`logistics.ts:894-898`; `reputation.ts:154-161`).

## What is broken or missing for an AI agent

- **Two standing systems, only one priced for elevators (F-04).** `settle_elevator` passes `counterpartyScore: getReputationScore(state, dest)` into `settledLotPriceCents` (`logistics.ts:627,761`), not `counterpartyStanding[dest]`. A missed window lowers `counterpartyStanding` but leaves `getReputationScore` untouched, so the next elevator sale's ±5% reputation band and terms do not reflect the miss. The agent sees "standing fell" in `get_market_standing` yet the elevator price is unchanged — a false signal for this lens.
- The persona explicitly avoids direct channels and forwards, so the channels that *do* consume `counterpartyStanding` are out of scope; the missed-window standing change therefore has no buyer-term effect reachable by this agent.
- `recordSaleReputation` uses only `revenueCents >= 50_000 ? 2 : 1` (`reputation.ts:159`) — it never consults delivery punctuality or `counterpartyStanding`, so on-time hauling cannot earn the elevator reputation band either. The "missed windows hitting standing → buyer terms" promise is half-wired.
- `buildObservation` does not expose `counterpartyStanding` (only apiary `buyerStanding` at `observe.ts:222,760`), so the agent must call a separate tool to see it and no enabling tool links the miss to the standing read.

## How to fix

- Make elevator settlement price both signals: pass `counterpartyStanding[dest]` into `settledLotPriceCents` alongside (or folded into) `counterpartyScore`, or have `applyDeliveryWindowMisses` also call `adjustReputation(state, buyer, delta, 'delivery window missed', clock)` so the priced score moves.
- Have `recordSaleReputation` factor on-time delivery/standing into the gain, and mirror `counterpartyStanding` into `Observation` (e.g. `buyerStanding` map) with an enabling link to `get_market_standing`.
- Add a season-over-season test asserting that a missed window lowers the next elevator sale's `priceCentsPerUnit` and that `get_market_standing` reports the same direction.

## Evidence

- Source: `direct-channels.ts:23-43,78-98`; `market-system.ts:12,599-601`; `markets.ts:12,616-649`; `market-channels.ts:16,184-203,518`; `marketing-contracts.ts:596,873`; `livestock/registry-livestock-sales.ts:285`; `state/types.ts:290`; `reputation.ts:61-64,95-100,154-161`; `logistics.ts:627,761,894-898`; `market-sale-paths.ts:123-135`; `observe.ts:222,518-523,760`.
- Test: `tests/unit/engine/physical-delivery-hauling.test.ts:238-263` confirms the standing write; `tests/unit/engine/v3-finance-wiring.test.ts:253-255` confirms reputation/penalty price deltas in `settledLotPriceCents`. Probe status: dispatcher probe ran successfully this session; no live model provider (EIO caveat F-12).
