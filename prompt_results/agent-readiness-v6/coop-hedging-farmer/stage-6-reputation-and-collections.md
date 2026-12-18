# Stage 6 - Reputation and collections

Persona record: seed `1` (fixed; **no run executed**), ruleset `realism_v1`, `standard` opening, 365-day horizon.
Verdict: **Partially functional** - reputation is a live settlement input and collections settle, but a seller shortfall is recorded against the buyer and later haircuts the farm's own receivable (CH-04), the buyer-default path is only reachable through that misattribution, and the delivery-miss leg has no writer (CH-19).

## Scope

Trace completed sales/defaults into `recordSaleReputation`/`recordDefaultReputation`, price/terms multipliers, scheduled collections, appeals and `get_reputation`; verify reputation affects live settlement rather than only a readout.

## Evidence matrix

| Gate | Public tool/action | Registration and availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV | Source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `get_reputation` | `community.ts:423`, order 83, phase `*`, read-only | `reputationReport` / per-counterparty record | none | none | reads `state.reputation.counterparties` | score, band, defaults, violations, last reason; neighbour branch overrides with community standing | none | `src/farmbench/engine/reputation.ts#reputationReport` | source-verified |
| Exposed | `get_market_standing` | `market-channels.ts:442`, order 80, phase `*`, read-only | dumps the persisted `marketSalePaths` seam | none | none | reads `defaults`, `blacklistedBuyers`, `counterpartyStanding`, `directSales` | raw counters only; no blended standing or multipliers | none | `src/farmbench/engine/buyer-standing.ts#getBuyerStanding` (not called here) | source-verified |
| Executed | sale reputation | forward delivery and negotiated/direct/elevator sales call `recordBuyerSale` | `recordSaleReputation` (+1, or +2 at >= 50,000c) | writes the reputation record under the resolved standing key | in settlement | `assertReputation` bounds the record | report shows it | changes the next price multiplier | `src/farmbench/engine/reputation.ts#recordSaleReputation` | source-verified |
| Executed | seller shortfall | `settleDueForwardContracts` shortfall branch | docks `marketSalePaths.counterpartyStanding` and calls `recordDefaultReputation(next, contract.buyer, netLoss)`; writes `buyer_default:<contractId>` | both buyer-keyed | market phase | marker read by deferred-pay settlement | `CONTRACT_DEFAULT` notice | buyback payable through `payOrAccrue` | `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` | source-verified |
| Executed | deferred-pay haircut | payment-day branch reads `buyer_default:<id>` | 50% haircut, blacklists the buyer, docks standing 25, files `BUYER_DEFAULT` + write-off notices, calls `recordDefaultReputation` | writes `marketSalePaths` and reputation | evening phase | marker + blacklist; no invariant reconciles them | notices | cash paid = receivable - haircut; marketing debit | `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` | source-verified |
| Executed | collections | `settleDueCollections` runs inside forward settlement in the evening phase | pays each due `collection` scheduled item | cash debit / marketing credit | market evening pass | scheduled id consumed once | `COLLECTION_RECEIVED` | cash | `src/farmbench/engine/marketing-contracts.ts#settleDueCollections` | source-verified |
| Exposed | `appeal_contract_default` | `market-channels.ts:269`, order 79, phase `M/A/E` | evidence gate then fee, standing +10, blacklist cleared, default markers cleared, reputation restored | writes `marketSalePaths`, reputation | none | evidence may be the farm's own default marker | `APPEAL_GRANTED` | 25,000c fee | `src/farmbench/engine/marketing-contracts.ts#appealEvidenceSatisfied` | source-verified |
| Effective | price multiplier | `getBuyerStanding` price/terms multipliers feed forward delivery base price, elevator and direct channels, option premium, futures floor and negotiation | - | - | - | neutral 50 = 1.0 | - | changes cash received | `src/farmbench/engine/reputation.ts#reputationPriceMultiplier` | source-verified |
| Settled | NAV | reputation and standing are intentionally not NAV assets | - | - | - | - | - | no bucket | `src/farmbench/engine/scoring.ts#computeNav` | source-verified |

## Full trace

1. **Write.** A settled sale calls `recordBuyerSale(next, contract.buyer, revenue)`, which resolves the buyer to one standing key (`spot_elevator`, `elevator-staff` and `elevator` are one buyer) and calls `recordSaleReputation`, raising the 0-100 score.
2. **Read.** `getBuyerStanding` resolves the same key, blends the reputation score with persisted delivery standing (average), folds regulator compliance at 25% weight, and reports the price/terms multipliers and any blacklist.
3. **Price.** Forward delivery multiplies its engine base price by the standing price multiplier; elevator, direct and option paths do the same through their own readers. Neutral 50 is exactly 1.0.
4. **Collections.** A deferred-pay delivery posts to `receivables`. On the payment day the receivable settles to cash; a buyer-default marker applies the published 50% haircut and blacklists the buyer. A `collection` row (recovery share 0 by default) would settle in the evening pass.
5. **Appeal.** An appeal needs an evidence string plus a recorded marker (buyer default, safety inspection or force majeure), charges a 25,000c fee, clears the blacklist and the buyer's default markers, and restores 30 reputation points.

## Defects and notes

- **CH-04 (High):** the seller-shortfall branch writes `buyer_defaultKey(contract.id)` and calls `recordDefaultReputation` on the **buyer**. Deferred-pay settlement later reads that marker as a buyer default: the farm's own receivable is haircut 50%, the buyer is blacklisted, and the farm loses access to that buyer. The only writer of the buyer-default marker is the seller's shortfall, so the "buyer nonpayment" path is not an independent event.
- **CH-19 (Low):** `delivery_miss:<buyer>` has no positive writer; `deliveryMissPenaltyCents` is always 0 and missed-window bushels are only charged as a direct cash loss in `applyDeliveryWindowMisses`.
- **CH-16 (Low):** `appeal_contract_default` computes a seeded draw and then hard-codes `granted = true`; the evidence gate accepts the farm's own `buyer_default:` marker, so a defaulting seller can self-corroborate an appeal and net reputation/standing.
- **Note (Low):** `get_reputation` alone shows the reputation graph, and `get_market_standing` only dumps the raw `marketSalePaths` seam; no tool publishes the blended `BuyerStanding` (price/terms multipliers, regulator blend, blacklist cause) that actually prices deals. A band-blacklisted buyer is pointed at `get_market_standing`, which cannot resolve it.
- **Note (Low):** the buyer-default collection row is unreachable in practice because the published recovery rate is 0 (`BUYER_DEFAULT_COLLECTION_RECOVERY_PCT`), so the "delayed collection" branch never books.

## Residual risk

- No run executed: the shortfall -> marker -> haircut chain is a source trace; no committed test drives it end to end.
- Only the standard opening and seed 1 are recorded; other counterparties and the regulator blend were read but not exercised.
