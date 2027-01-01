# Stage 5 — Reputation and buyer standing

> **Run context:** seed not run; `rulesetId realism_v1`; opening scenario `farm-year-1y` (`configId: standard`); horizon 365 days. Evidence class: `source-verified`; no runtime probe.

**Stage verdict: Partially functional.** V30-01 is confirmed live: settlement is priced through the state-derived buyer-standing accessor, and a missed window moves that standing, so later settlement pays a different price. The read surface is split across two tools (EM-07) and the `deliveryMissPenaltyCents` field is a stale zero (EM-11).

## Complete trace

| Step | Symbol | Evidence |
|---|---|---|
| Standing key | `buyer-standing.ts#buyerStandingKey`, `standingKeyForBuyer` | `elevator` / `elevator-staff` / `spot_elevator` fold to one key; a processor id maps to `resolveProcessorReputationKey(state)`; a storage id (e.g. `bin-1`) stays distinct (which is how EM-01 pollutes reputation). |
| Reputation read | `reputation.ts#getCounterpartyReputation`, `getReputationScore`, `counterpartyReputationMultipliers`, `reputationPriceMultiplier`, `reputationTermsMultiplier`, `REPUTATION_TRUSTED_MIN_SCORE` (85) | Score 0..100; price multiplier `0.95 + score/1000` (0.95..1.05); terms `0.9 + score/500` (0.9..1.1); bands trusted/good/neutral/watch/blacklisted. |
| Blended standing | `buyer-standing.ts#getBuyerStanding` | `score = deliveryStanding === null ? reputationScore : round((reputationScore + deliveryStanding)/2)`; `priceMultiplier = reputationPriceMultiplier(score) × regulatorComplianceFactor`; `termsMultiplier` likewise; blacklist from the persisted list or the blacklisted band; `deliveryMissPenaltyCents` hard-coded `0`. |
| Sale write | `buyer-standing.ts#recordBuyerSale` → `reputation.ts#recordSaleReputation` → `adjustReputation` | +2 when revenue ≥ 50,000 cents, +1 otherwise, keyed to the canonical standing key. Called by `settle_elevator` and `sell_spot` (and other outlets). |
| Default write | `reputation.ts#recordDefaultReputation` | −25 or −30 depending on lost cents; blacklisting is driven elsewhere through `marketSalePaths.blacklistedBuyers` / the score band. |
| Miss write | `market-system.ts#applyDeliveryWindowMisses` → `deliveryWindowStandingDelta` (direct-channels.ts) | On a missed night: `-min(15, 5 + ceil(daysLate))` to `marketSalePaths.counterpartyStanding[buyer]`, with `buyer = rankedBuyerId ?? productId` (e.g. `spot_elevator`, read across aliases to the `elevator` key). |
| Price effect | `logistics.ts#rankHaulDestinations` (`deriveBuyerTerms`: basis `(standing − 70) × 2` cents/bu) and `market-sale-paths.ts#settledLotPriceCents` (`reputationPriceMultiplier(counterpartyScore)`) | Both `sell_spot` and `settle_elevator` invoke `getBuyerStanding` before pricing; a miss lowers `score`, so the multiplier and the matrix basis both drop on all later sales to that buyer. |
| Freight/queue unaffected | `freight.ts`, `elevatorQueueCost` | Standing does not move freight or queue cost. |
| Observation | `get_market_standing` (market-channels.ts) returns `defaults`, `blacklistedBuyers`, `counterpartyStanding`, `directSales`; `get_reputation` (community.ts) returns the counterparty graph with band and `buyerStaff`; `buildSalesObservationSlices` includes `deliveryStanding`, `deliveryMissPenaltyCents`, `buyerStanding` | The two reads are separate: `get_market_standing` has no score/band/blended standing, `get_reputation` has no `counterpartyStanding` delivery figure (EM-07). |

## What is verifiably live

- **Reputation-priced settlement:** `settle_elevator` passes `counterpartyScore: buyerScore` to `settledLotPriceCents`; `sell_spot` multiplies the base quote by `destStanding.priceMultiplier`. Both use the same accessor. Therefore V30-01 is real in source.
- **Missed-window → later price:** the Night miss lowers the blended score; the next `get_elevator_matrix` basis for that channel drops (2 cents/bu per point below 70) and the next settlement's `reputationPriceMultiplier` drops within 0.95..1.05. This is a real, non-notice-only consequence.
- **Blacklist gate:** `buyerStandingBlock` returns `BUYER_SUSPENDED` with `enablingTool: appeal_contract_default` (listed) or `get_market_standing` (band) before pricing in `settle_elevator`, `sell_spot` and other outlets.
- **Sales move standing:** `recordBuyerSale` is called by both settlement paths; the write lands on the same key the read resolves (documented and source-verified).

## Defects

- **EM-07 (Medium).** No single read shows the effective buyer standing that will price the next settlement. `get_market_standing` returns only the raw delivery-standing map, and `get_reputation` returns only the reputation graph; the blended `getBuyerStanding` value is not exposed as one row. An agent cannot see the score the `settle_elevator` price will use without re-deriving the blend `(rep + delivery)/2` itself.
- **EM-11 (Low).** `getBuyerStanding.deliveryMissPenaltyCents` is hard-coded to 0 and still printed by `settle_elevator` (`deliveryMissPenaltyCents`) and by the observation slice. It is not a real penalty input (the real consequence is the Night ledger `delivery` loss + standing move). The legacy `market-system.ts#deliveryMissPenaltyCents` helper has no live caller.
- **EM-01 spills into this stage.** When `sell_spot` bypasses delivery in the standard run, `recordBuyerSale` writes the sale reputation to `deliveryDest` (a bin id or `elevator`), not to a buyer; that pollutes the reputation graph with non-buyer keys.

## Gate checklist

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `get_market_standing` and `get_reputation` both registered, phase `*`, read-only. |
| Reachable | Pass | No prerequisites. |
| Executed | Pass | Sale and miss write paths are wired to the same standing key the settlement read uses. |
| Effective | Pass | Price multiplier applied once in `settledLotPriceCents` (settle_elevator) and once in the `sell_spot` quote (no double application). Basis moves the matrix. |
| Observable | Partial | Split reads; no combined effective standing; stale zero penalty field. |
| Settled/durable | Pass | Scores persisted under `state.reputation.counterparties`; delivery standing under `state.extendedSystems.marketSalePaths.counterpartyStanding`; both survive the tick and are bounds-checked (`clampStanding` 0..100; `adjustReputation` clamps). |

---

## Post-remediation status (2026-12-31)

**Stage verdict: Fully functional.** EM-07 (`get_market_standing` publishes the blended standing rows) and EM-11 (stale zero `deliveryMissPenaltyCents` removed) are implemented and unit-test-verified; the EM-01 spill into reputation is closed by the delivery-gate fix. See [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31).
