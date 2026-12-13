# Stage 6 - Reputation and collections

Completed sales and defaults feed counterparty reputation, which prices later settlement and terms; buyer-default collections and appeals. Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| Exposed | `get_reputation` (community 83); `appeal_contract_default` (market-channels); sale and contract tools that record reputation | `src/farmbench/tools/registry/community.ts:417`; `src/farmbench/tools/registry/market-channels.ts:268` | source-verified | Pass |
| Record - sale | `recordSaleReputation` adds +1 (+2 at >= 50,000c revenue) to the buyer's score | `src/farmbench/engine/reputation.ts#recordSaleReputation` | source-verified | Pass |
| Record - default | `recordDefaultReputation` subtracts 25 (30 above 100,000c lost) and is called on forward default and credit default paths | `reputation.ts#recordDefaultReputation`; `marketing-contracts.ts:1018,1403`; `credit.ts:545` | source-verified | Pass |
| Effective - price | `reputationPriceMultiplier` spans 0.95..1.05 (neutral 50 = 1.0) and is applied in live settlement: market sale paths, elevator, buyer standing, logistics readout | `reputation.ts:109`; `src/farmbench/engine/market-sale-paths.ts:621`; `src/farmbench/engine/elevator.ts:1321`; `src/farmbench/engine/buyer-standing.ts:87,144` | source-verified | Pass |
| Effective - terms | `reputationTermsMultiplier` spans 0.9..1.1 and drives credit terms, consultation fees and processor settlement lag | `reputation.ts:115`; `src/farmbench/engine/credit.ts:779`; `src/farmbench/engine/consultation.ts:535`; `markets.ts:1409-1412` | source-verified | Pass |
| Collections | Buyer default posts the 50% haircut and books `COLLECT-<contract>` after 30 days only when recovery > 0; `settleDueCollections` pays due collection items in the evening. With `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0` no collection is ever booked | `marketing-contracts.ts:148,156,163,921-940`; `#settleDueCollections`; `#settleDueForwardContracts` calls it at :1021 | source-verified | F21-B (Low) |
| Appeal | `appeal_contract_default` exists as a registered market-channels tool; the sign path points a blacklisted buyer at it | `market-channels.ts:268`; `marketing-contracts.ts:488-497` | source-verified | Pass |
| Observable | `get_reputation` returns the per-counterparty graph separately from financial standing; neighbour ids map to community standing; `regulatorStandingView` exposes regulator standing in observation | `community.ts:417`; `reputation.ts#regulatorStandingView`; `src/farmbench/engine/observe-views.ts:5170` | source-verified | Pass |
| Settled / durable | Reputation lives on the persisted `reputation.counterparties` seam and is validated by community invariants; score is clamped | `src/farmbench/engine/state/invariants-community.ts`; `reputation.ts#clampScore` | source-verified | Pass |
| Repeatable | Every sale/default adjusts the same persisted score; multipliers are pure reads, so repeat cycles compound deterministically | `reputation.ts` | source-verified | Pass |

## Notes

- Reputation is not a separate tradeable asset: it changes price and terms multipliers at settlement and is read back by `get_reputation` (source-verified).
- F21-B: the zero recovery constant makes the advertised collection leg unreachable at the published value. It is a Low calibration/product finding, not a money-mint: the haircut is written off to `marketing` either way.
