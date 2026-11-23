# Stage 3 — Price effect

The central claim is that a better counterparty score actually raises cash, not just a displayed number. This is the strongest part of the audit: `reputationPriceMultiplier` has three independent live settlement paths, caller-supplied prices are rejected in favour of engine quotes, and a spot sale feeds its own reputation update. The limits are magnitude (±5%), a missing score argument in `sell_spot`'s lot-pricing call, and a mislabeled "score" in direct-channel pricing that is really the separate standing track.

## What works

- `counterpartySalePriceCents` (`src/farmbench/engine/market-system.ts:819-833`) takes the base from `marketPrice(state.market, crop)` — never from a caller — reads `getReputationScore(state, counterpartyId)` and returns `max(1, round(base × reputationPriceMultiplier(score)))`. Its only production caller is the `sell_spot` dispatcher tool (`src/farmbench/tools/registry/markets.ts:42,201-205`); the tool rejects any `priceCents` argument with `INVALID_SALE` (`:185-194`) and uses the quote as its price (`:209-216`). [[lat.md/events-markets#Markets and prices]]
- Spot settlement is real: `sellSpot` / `sellSpotLot` (`markets.ts:518-538`) decrement the same graded lot, post ledger entries and refresh cash; `recordSaleReputation(result.state, 'elevator', revenue)` (`:539-543`) then raises elevator reputation (gain 2 for ≥50,000¢, else 1 — `reputation.ts:154-161`), which raises the next spot quote. This is a genuine reputation→price→cash feedback loop.
- `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:109-180`) applies the same multiplier through `applyCounterpartyTerms` (`:123-135`) when `counterpartyScore` is supplied. Live suppliers of that score are `settle_elevator`/haul (`src/farmbench/tools/registry/logistics.ts:627,761`, using `getReputationScore(state, dest)`) and `sell_direct` (`src/farmbench/tools/registry/market-channels.ts:365,523-535`, using `counterpartyStanding`). [[lat.md/marketing-channels#Direct channels]]
- Forward settlement applies the multiplier to the contract base price: `counterpartyReputationMultipliers(next, contract.buyer)` (`src/farmbench/engine/marketing-contracts.ts:687`) yields `.price`, used at `:688-691`. `settleDueForwardContracts` is called on every tick by `createMarketSystem` (`market-system.ts:184`), which is bound in `createStandardSystems` (`src/farmbench/engine/systems.ts:181`) and the canonical system order (`src/farmbench/engine/tick.ts:29`). Reputation therefore reaches cash through the live 1460-tick season, not only through tool calls.

## What is broken or missing for an AI agent

- **`sell_spot` omits `counterpartyScore` at lot pricing.** The `settledLotPriceCents` call at `markets.ts:440-470` passes lot value, grade and delivery penalty but no `counterpartyScore`; only the earlier `quote` (line 201) carries reputation. If a lot's book value or grade floor dominates (`:170-178`), the reputation premium can be diluted or lost at the settled-price step.
- **"counterpartyScore" in `sell_direct` is not a reputation score.** `market-channels.ts:528-530` passes `priorSales?.counterpartyStanding?.[channelId] ?? 70` — the separate standing track — into a field documented as "Buyer reputation score" (`market-sale-paths.ts:81`). A buyer with a high reputation but a low standing (or vice versa) is priced inconsistently across channels.
- **Premiums are capped and tiny.** `reputationPriceMultiplier` spans only 0.95–1.05 (`reputation.ts:61-64`), and `settledLotPriceCents` treats the graded market quote as a floor/ceiling for ungraded book value (`:170-178`). No evidence exists of reputation premium reaching NAV beyond the cash it posts; reputation itself is explicitly excluded from NAV (`reputation.ts:4-7`).
- **No counterfactual evidence.** No driver or scenario compares trusted vs blacklisted buyer NAV; the reference year is crop-only and cannot isolate price transmission. [[lat.md/validity-evidence#Validity evidence#Baselines]]

## How to fix

1. Pass a state-derived `counterpartyScore: getReputationScore(state, 'elevator')` into the `settledLotPriceCents` call at `markets.ts:440` so the multiplier is applied once, consistently, at the settled-price step.
2. Rename `counterpartyScore` to `counterpartyStandingScore` at `market-channels.ts:530` (or feed it from `getReputationScore`) and unify the two tracks so a score means the same thing across channels.
3. Add a seeded counterfactual test asserting higher realized cash/NAV for a score-100 elevator than a score-0 elevator on the same lot, and extend the reference-year checker to report reputation-adjusted revenue.

## Evidence

Source-verified: `market-system.ts:819-833,184`; `markets.ts:42,185-194,201-216,440-470,518-543`; `market-sale-paths.ts:81,109-180`; `reputation.ts:61-64,103-113,154-161`; `logistics.ts:627,728-761`; `market-channels.ts:365,523-535`; `marketing-contracts.ts:687-691`; `systems.ts:181`; `tick.ts:29`. Runtime probe unavailable (canonical-JSON failure), see folder README.
