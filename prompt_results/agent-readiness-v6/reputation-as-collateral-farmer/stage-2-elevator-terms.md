# Stage 2 — Elevator terms (standing changes price/terms)

**Verdict: implemented and consequential — but `settle_elevator` stacks two
reputation multipliers and drops the regulator factor its quote includes
(REP-03).**

## Evidence matrix

| §3 gate | Evidence (source-verified) | Symbol / file |
|---|---|---|
| Exposed | `sell_spot`, `settle_elevator` (via `haul_load` path), `get_elevator_matrix`, `counterpartySalePriceCents` quote helper | `tools/registry/markets-tool-sell-spot.ts`, `tools/registry/logistics.ts`, `engine/market-system.ts:1297-1318` |
| Reachable | Persisted buyer score (reputation blended with delivery standing) | `engine/buyer-standing.ts:100-145` |
| Executed | Quote: `round(marketPrice × getBuyerStanding.priceMultiplier)` where priceMultiplier = `reputationPriceMultiplier(score) × regulatorComplianceFactor` | `market-system.ts:1316-1317`, `buyer-standing.ts:130-132,82-91` |
| Effective | Spot settlement: `settledLotPriceCents(counterpartyScore: destStanding.score)` applies `reputationPriceMultiplier(score)` once inside the helper | `markets-tool-sell-spot.ts:615`, `market-sale-paths.ts:536-550` |
| Effective (elevator) | `settledLotPriceCents(counterpartyScore: buyerScore)` **then** `applyReputationTermsToSettlement(price, buyerScore)` = `reputationTermsMultiplier(score)` — two stacked multipliers | `logistics.ts:1737-1745`, `elevator.ts:1343-1354` |
| Observable | Sales observation publishes `priceMultiplier` (with regulator factor) and `processorPriceMultiplier/TermsMultiplier` | `observe-views.ts:786-788,802-805,1486-1499` |
| Settled/durable | Price differences post as real cash via `sellSpotLot`; sale then records +1/+2 reputation (REP-02 loop) | `markets.ts:802-893`, `logistics.ts:1880` |
| Repeatable | Score 100 elevator stack = 1.05 × 1.10 = **1.155** vs spot 1.05 vs neutral 1.00 (source-derived) | formulas above |

## Complete trace

Standing read: `getBuyerStanding(state, buyerId)` (`buyer-standing.ts:100`):
reputation score via `counterpartyReputationMultipliers`; delivery standing
from `marketSalePaths.counterpartyStanding` if finite; blended
`score = delivery===null ? reputation : round((rep+delivery)/2)` (`:109-118`);
`priceMultiplier = reputationPriceMultiplier(score) × regulatorComplianceFactor`
(`:130-132`), terms likewise (`:133-135`); `regulatorComplianceFactor =
1 + (reputationPriceMultiplier(regulatorScore)−1)×0.25` (`:82-91`, weight
at `:79`) — range 0.9875–1.0125.

Quote path: `counterpartySalePriceCents` (`market-system.ts:1297`) uses that
full `priceMultiplier`. Spot settlement: `sell_spot` computes that quote
(`markets-tool-sell-spot.ts:242-251`) but settles at
`settledLotPriceCents(..., counterpartyScore: destStanding.score)` (`:615`),
which internally applies only `reputationPriceMultiplier(score)` minus
delivery-miss penalty (`market-sale-paths.ts:536-550`) — **the regulator
factor in the quote never reaches spot cash** (≤1.25% divergence).

Elevator settlement (`logistics.ts:1510-1745`): `buyerScore = standing.score`
(`:1552`) → `settledLotPriceCents(counterpartyScore: buyerScore)` (price
multiplier, `:1738`) → `applyReputationTermsToSettlement(floored, buyerScore)`
(terms multiplier, `:1742-1745`; `elevator.ts:1343-1354`) → ticket/cash.
`lat.md/finance.md:79` states reputation "applies once per ticket" — the
elevator path applies it twice (price **and** terms), and the result data
reports only `reputationTermsMultiplier` (`logistics.ts:2003`), so the
observation quote (single priceMultiplier) understates elevator settlement
at high standing and overstates the regulator effect everywhere.

Forward-contract settlement is the clean path: `getBuyerStanding(...).
priceMultiplier` once (`marketing-contracts.ts:1066-1070`), Night limit
fills read the same block (stage 4).
