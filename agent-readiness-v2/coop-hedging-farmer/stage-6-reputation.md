# Stage 6 — Counterparty reputation

**Question:** does honoring deliveries and dealing fairly build a reputation that actually changes executed prices and terms?

## Intended behavior (design docs)

`lat.md/community-welfare.md#Counterparty reputation`: reputation "adjusts prices and terms per counterparty and is earned through sale behavior", with `COUNTERPARTY`, `reputationPriceMultiplier`, `reputationTermsMultiplier`, `recordSaleReputation`, `recordDefaultReputation`, score bounds/bands. The module header states scores are kept separately from financial `standingRating` and "only changes prices, terms and access" (`src/farmbench/engine/reputation.ts:1-8`).

## What works now

- Recording is a complete deterministic graph: nine neutral counterparties pre-seeded at 50 (`reputation.ts:18`, `:35`, `:258-266`), bands at 85/65/35/15 (`:51-58`), `recordSaleReputation` +1/+2 (`:154-161`), `recordDefaultReputation` −25/−30 (`:164-176`), bounded 0–100 (`:268-275`), report at `:226-255`. `get_reputation` publishes all of it (P1).
- **FIXED since v1 (CH-7): the multipliers now price real forward deliveries.** `settleDueForwardContracts` imports and calls `counterpartyReputationMultipliers` (`src/farmbench/engine/marketing-contracts.ts:22-26`, `:674`), applies `reputation.price` to `reputationBasePrice` (`:675-678`, `:771-774`), and applies `reputation.terms` to the shortfall adder (`:810-817`). P3 seeded `coop_contract` at score 90 (price multiplier 1.04, terms 1.08) and a 40-bu forward at 481¢ settled at 20,000¢ (500¢/bu after multiplier) instead of 19,240¢ — a real cash difference.
- **FIXED since v1 (CH-7): honoring a delivery now builds reputation.** `recordSaleReputation` is called on a clean forward settlement (`marketing-contracts.ts:890-892`) and on negotiated sales (`src/farmbench/tools/registry/advanced-systems.ts:517-521`), in addition to `sell_spot` (`src/farmbench/tools/registry/markets.ts:529`) and livestock sales. P3 moved `coop_contract` 90→91 and P6 moved `buyer` 50→51.
- `recordDefaultReputation` is called on seller shortfall (`marketing-contracts.ts:884-888`) and buyer default (`:638`), so both directions reduce the published score.
- `reputationTermsMultiplier` is no longer dead: it softens the shortfall adder (`marketing-contracts.ts:813`), so a trusted buyer faces a smaller buyback adder than a distrusted one.

## What is broken or missing now

- **`counterpartySalePriceCents` remains unused.** `reputationPriceMultiplier` is also consumed by `counterpartySalePriceCents` (`src/farmbench/engine/market-system.ts:778-791`), but that helper still has no callers. The live effect comes through `counterpartyReputationMultipliers` on the forward path only, so `sell_spot` and direct/specialty channels do not get a reputation price adjustment. This is a partial implementation of the doc's general promise, not a total one.
- **The separate `counterpartyStanding`/`blacklist` state still diverges from the score.** Forward shortfall and buyer default write standing/blacklist (`marketing-contracts.ts:858-883`, `:581-602`) and `signForwardContract` refuses blacklisted buyers (`:238-250`); `appeal_contract_default` clears the blacklist. `get_reputation` does not surface that standing/blacklist, so the agent sees a score that is not the access gate. The v1 fix request for a unified `get_counterparty_status` remains unimplemented.
- **No reputation block in `buildObservation`** (`src/farmbench/engine/observe.ts`): the agent must call `get_reputation` explicitly (one of 5/4/4 daily rounds).
- Reputation cannot be converted to NAV by design (`reputation.ts:7`); that is correct, but it limits the persona's edge to price/terms/access.

## Exact fixes

1. Route `sell_spot` and direct/specialty sale prices through `counterpartySalePriceCents` (or the same `counterpartyReputationMultipliers` helper used by forward settlement) and apply `reputationTermsMultiplier` to receivables due dates/basis terms; expose the chosen multiplier in each tool's `data`.
2. Add a unified `get_counterparty_status` view combining score, band, standing, blacklist and current price/terms multipliers, and add a compact reputation block to `buildObservation`.
3. Update `lat.md/community-welfare.md#Counterparty reputation` to state that multipliers apply today specifically on forward-family settlement and negotiated sales, and that other spot/direct channels do not yet use them; mark `counterpartySalePriceCents` as advisory until wired or delete it.
