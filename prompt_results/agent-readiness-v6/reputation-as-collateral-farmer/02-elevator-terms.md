# Stage 2 — Elevator terms

## Scope

Better standing really changes price or terms at the elevator outlet.

## Evidence matrix

| Gate | Result | Evidence (current source) | Evidence class |
|---|---|---|---|
| Exposed | Pass | `sell_spot` (`markets`, order 22, phase `E`; declaration at `markets-tool-sell-spot.ts:123`), `settle_elevator` (`logistics`, order 1486 declaration, `M/A/E`), `get_elevator_matrix` (`logistics`, order 849), plus standing reads `get_reputation`, `get_community`, `get_market_standing`, `get_observation`. | source-verified |
| Reachable | Pass | Every completed sale writes `recordBuyerSale(state, dest, revenue)` (`logistics.ts:2092` for `settle_elevator`; `markets-tool-sell-spot.ts:786`; `market-system.ts:2082` for limit fills). `standingKeyForBuyer` folds `spot_elevator`, `elevator-staff` and `elevator` onto one key (`buyer-standing.ts:26,61`). | source-verified |
| Executed | Pass | `recordSaleReputation` (`reputation.ts:252`) → `adjustReputation` (+2 if `revenueCents >= 50_000`, else +1) persists bounded score, incrementing `defaults` only on default reasons. | source-verified |
| Effective (price) | Pass | `settle_elevator` reads `getBuyerStanding(state, dest)` (`logistics.ts:1657`) and passes `counterpartyScore: buyerScore` into `settledLotPriceCents` (`logistics.ts:1917`). `market-sale-paths.ts#settledLotPriceCents` applies `reputationPriceMultiplier(counterpartyScore)` (`market-sale-paths.ts:794-808`). `sell_spot` applies `destStanding.priceMultiplier` (`markets-tool-sell-spot.ts:475`). Forward settlement applies `standing.priceMultiplier` (`marketing-contracts.ts:1302`). | source-verified |
| Effective (terms) | Partial | `termsMultiplier` is computed and returned from `settle_elevator` (`logistics.ts:2218`), but no elevator price, queue, drying, dockage or delivery-window calculation consumes it. Terms actually price **contract shortfall** (`marketing-contracts.ts:1476`) and processor tenure (`markets.ts:1901`), not the elevator. | source-verified |
| Observable / recoverable | Pass (partial) | `get_observation` `buyerTerms` publishes `standingBand`, `priceMultiplier`, `processor*` multipliers (`observe-views.ts:2965-2983`); `get_reputation` gives score/band; `get_community` gives `buyerStaff` score/band/priceMultiplier (`community.ts:143-155`). `get_elevator_matrix` itself does not surface standing. No explicit "next enabling tool" is returned for raising standing. | source-verified |
| Settled / durable | Pass | Score and multipliers are read from state in the settlement call; the reputation graph is persisted and reload-verified (`invariants-standing-reload.ts`). Sold-price cash posts through the ledger at the multiplied price. | source-verified |
| Repeatable / economical | Partial | The next sale sees the updated score automatically (state read at the next handler call). However the flat +2 per ≥ $500 ticket permits reaching trusted (85) with 18 split `settle_elevator` partials from one lot; partials use a `-Q<bu>-N<n>` ticket key (`logistics.ts:1725-1745`) and carry no per-ticket friction (REP-03). | source-verified |

## Full trace — `settle_elevator`

1. **Schema / dispatch.** `settle_elevator` in `logisticsToolEntries` (`src/farmbench/tools/registry/logistics.ts:1486`), phase `M/A/E`; normalized by `normalizeToolArgKeys` and validated by `validateToolArgs`.
2. **Lot resolution.** `lotId` required; replay guard against `state.elevator.settlements`; `assertLotSaleable`, lien, `NOT_AT_ELEVATOR` (requires `haul_load`), graded-lot hold and `lotSettlementGuard` all run before pricing.
3. **Standing.** `const standing = getBuyerStanding(state, dest)` (`:1657`); `buyerStandingBlock(state, dest)` (`:1658`) refuses a suspended buyer with `BUYER_SUSPENDED`.
4. **Price.** `marketPriceCents` from `destinationRealizedPriceCents` (market + ranked premium/basis); `settledLotPriceCents({ …, counterpartyScore: buyerScore })` (`:1917`) applies `reputationPriceMultiplier(buyerScore)` to the floor and the grade floor.
5. **Settlement.** `sellSpotLot` posts cash/marketing; `persistElevatorSettlement` writes the once-keyed `ElevatorSettlementRecord`; `recordBuyerSale(sale.state, dest, finalRevenue)` (`:2092`) lifts the buyer's score.
6. **Result.** Response returns `buyerReputationScore`, `buyerStanding`, `reputationTermsMultiplier`, `priceCentsPerUnit`, `ticketId` (`:2206-2218`).
7. **Observation / NAV.** `buildSalesObservationSlices` mirrors the same blended standing (`observe-views.ts:1592-1594`) and applies `elevatorMultiplier` to the net quote display (`:1644`). NAV uses the ledger/inventory, not reputation, except landlord standing.

## Source-derived arithmetic (not runtime-probed)

At `score = 50` → `priceMultiplier = 1.000` and `termsMultiplier = 1.000`.
At `score = 85` (`REPUTATION_TRUSTED_MIN_SCORE`, `reputation.ts:90`) → `priceMultiplier = 1.035`, `termsMultiplier = 1.070`.
At `score = 100` → `priceMultiplier = 1.050`, `termsMultiplier = 1.100`.
So a $100,000 sale settles at a maximum +$5,000 premium at 100 standing, and 50 → 85 requires 18 sales of ≥ $500 (or 35 smaller sales) at the current `recordSaleReputation` rate.

## Status

- Evidence class: `source-verified` only; no `runtime-probed` claim.
- Outcome: **price channel fully functional; elevator terms multiplier is display-only**.
- Findings: REP-03 (sale splitting), REP-07 (raw-vs-blended standing on `spotQuoteForLot`/limit fills).

## Claims checked and resolved

- `counterpartyReputationMultipliers`, `buyerStandingBlock`, `regulatorComplianceFactor`, `recordDefaultReputation` are all live (not re-reported as open).
- The earlier note that only the vet consult fee was discounted is partially stale: the nutritionist is now priced (see stage 3); the remaining fee gap is agronomist + contractor (REP-01).

