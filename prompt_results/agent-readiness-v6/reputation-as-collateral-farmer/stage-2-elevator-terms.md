# Stage 2 — Elevator terms

Better standing really changes the price a priced buyer (including the elevator) pays: `getBuyerStanding` blends reputation, delivery history, blacklist and regulator compliance into one price multiplier consumed by the market quote. Evidence: **source-verified**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `get_market_standing`, `sell_product`/elevator sale tools |
| Reachable | Pass | elevator buyer id resolved via `buyerStandingKey` |
| Executed | Pass | `standingAdjustedPriceCents` (market-system.ts:1060-1065) applies `priceMultiplier` |
| Effective | Pass | `regulatorComplianceFactor` folds regulator standing into every priced buyer |
| Observable | Pass | `getBuyerStanding` publishes score, band, price/terms multipliers, penalty |
| Settled/durable | Pass | quote-based sale posts cash once via `sellSpotLot` |
| Repeatable | Pass | neutral standing (50) yields multiplier 1, so empty seams stay identical |

## Complete trace

- **Public tool / schema:** elevator sale (`deliver_to_coop` for co-op, spot/elevator `sell_product`); `get_market_standing` read-only.
- **Registration / predicate:** `market-channelsToolEntries` and community registry entries; buyer standing block checked before pricing.
- **Handler:** `market-system.ts:1145` calls `buyerStandingBlock(state, 'elevator')` and returns the specific code/enabling tool; `market-system.ts:1064` applies `getBuyerStanding(...).priceMultiplier`.
- **Engine mutation:** `buyer-standing.ts#getBuyerStanding:81` blends `counterpartyReputationMultipliers`, persisted `counterpartyStanding`, blacklist, `deliveryMiss` penalty and `regulatorComplianceFactor:63`.
- **Scheduler / Night:** standing writes occur in sale/delivery settlement; regulator factor is read at quote time.
- **Persisted state / invariants:** `state.reputation`, `marketSalePaths.counterpartyStanding`, `blacklistedBuyers`, regulator marks.
- **Observation / alert:** `get_market_standing` and `get_reputation`.
- **Ledger / NAV:** cash from sale posted by `sellSpotLot`; price multiplier changes cash, not NAV mint.
- **Source symbols:** `buyer-standing.ts#getBuyerStanding:81`, `#regulatorComplianceFactor:63`; `market-system.ts:1064`, `:1145`.
- **Evidence class:** source-verified.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `requestConsultation`, `reputationServiceFeeMultiplier`, `counterpartyReputationMultipliers`, `buyerStandingBlock`, `regulatorStandingView`. Historical stage analysis above is retained.
