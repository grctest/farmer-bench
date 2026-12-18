# Stage 2 — Elevator terms

**Stage claim:** Better standing really changes price or terms at the elevator outlet.

**Gate verdict:** **Fully functional** (source-verified), with one secondary caveat about the compliance-factor path into the elevator ticket (recorded in `verification.md`, not re-ranked as an open finding).

## Gate matrix

| Gate | Status | Decisive source evidence |
|---|---|---|
| Exposed | Pass | `settle_elevator` (`src/farmbench/tools/registry/logistics.ts#logisticsToolEntries`, order 54, domain `logistics`, phase `M/A/E`, lines 1403-1412) and `get_elevator_matrix` (order 54.25, phase `'*'`, lines 789-798), both provider-admitted (`registry.ts#providerVisibleTools`). |
| Reachable | Pass | Live elevator standing is written by `recordBuyerSale` on hauled-lot settlement (`logistics.ts:1964`) and on spot sales (`markets-tool-sell-spot.ts:786`), folded to the `elevator` key (`buyer-standing.ts#standingKeyForBuyer`). No caller price key is honoured: `settle_elevator` uses the engine market quote and echoes caller `priceCentsPerBu`/`basisCentsPerBu`/`premiumCentsPerBu` as inputs to an engine-derived value only in the no-lot `PREVIEW_ONLY` calculator (`logistics.ts:1415-1431, 1590-1595`). |
| Executed | Pass | `settle_elevator` posts one state-derived `elevatorSettlementTicketId` row per payment and rejects a replay of the lot or echoed receipt id (`logistics.ts:1435-1465`; `elevator.ts#elevatorSettlementTicketId`). |
| Effective | Pass | `getBuyerStanding(state, dest)` (1559) yields `score`, `priceMultiplier`, `termsMultiplier`; `settledLotPriceCents` applies `reputationPriceMultiplier(counterpartyScore)` (`market-sale-paths.ts#applyCounterpartyTerms`, 624-638) and `applyReputationTermsToSettlement` applies `reputationTermsMultiplier(buyerScore)` (`elevator.ts#1307-1318`, called at `logistics.ts:1811-1814`). `get_elevator_matrix` prices basis through `deriveBuyerTerms` at `BUYER_BASIS_CENTS_PER_STANDING_POINT=2` (`logistics.ts#348-384`). |
| Observable and recoverable | Pass | `get_elevator_matrix` publishes each buyer's realized price, queue, dockage and remaining receiving capacity; `get_reputation('elevator')` publishes score/band; `buyerStandingBlock` returns an enabling tool (see stage 4). |
| Settled and durable | Pass | Standing is stored in `state.reputation.counterparties['elevator']` plus `extendedSystems.marketSalePaths.counterpartyStanding` and `state.programsState.funds` delivery-miss markers; both survive the snapshot round-trip (`assertStandingReloadRoundTrip`). Elevator settlement posts ledger + cash in one replacement state (`logistics.ts:1219-1221` pattern and `buildSettlementTicket` path). |
| Repeatable and economical | Pass | `recordBuyerSale` gains +1, or +2 for revenue ≥ 50,000c (`reputation.ts#recordSaleReputation`, 252-259), once per sale; the standing key is the same on every outlet, so repeated elevator sales compound toward the trusted band (`REPUTATION_TRUSTED_MIN_SCORE=85`). |

## Evidence matrix

| Claim | Source symbol | Evidence class | Note |
|---|---|---|---|
| Elevator price/terms read one blended standing | `buyer-standing.ts#getBuyerStanding` (153-214) | source-verified | Blends `counterpartyReputationMultipliers`, `counterpartyStanding`, delivery-miss penalty, `regulatorComplianceFactor`, blacklist. |
| Elevator ticket refuses a suspended buyer | `buyer-standing.ts#buyerStandingBlock` (222-235), `logistics.ts:1560-1572` | source-verified | `BUYER_SUSPENDED` + `enablingTool`. |
| Engine-grade price, not caller price | `market-sale-paths.ts#settledLotPriceCents` / `#applyCounterpartyTerms` (624-638), `logistics.ts:1590-1595` | source-verified | `counterpartyScore` scales price; caller values are not the authority. |
| Terms multiplier reaches cash | `elevator.ts#applyReputationTermsToSettlement` (1307-1318), `logistics.ts:1811-1814` | source-verified | `Math.round(price * reputationTermsMultiplier(score))`. |
| Standing-scaled basis shown to the agent | `logistics.ts#BUYER_BASIS_CENTS_PER_STANDING_POINT` (348), `#deriveBuyerTerms` (355-384), `#rankHaulDestinations` (432-526) | source-verified | Basis from `counterpartyStanding`, premium from catalog. |
| Buyer-staff view is one buyer | `community.ts#buyerStaffView` (134-153), `buyer-standing.ts#buyerStandingKey` (27-31) | source-verified | Publishes `score/band/priceMultiplier`. |
| Exactly-once elevator posting | `elevator.ts#elevatorSettlementWithReputation` (1321-1347), `logistics.ts:1439-1465` | source-verified | Throws on a second multiplier application; derived ticket id blocks replay. |

## Complete trace

1. **Public tool/action + schema.** `settle_elevator` — `{ name, domain: 'logistics', action: 'settle_elevator', phase: 'M/A/E' }`; accepts `lotId`/`lot_id`/`ticketId`, optional `dest`/`destination`, optional `quantityBu`, and caller price keys that are not settlement authority (`logistics.ts:1403-1412`). `get_elevator_matrix` — read-only, phase `'*'`, `lotId` or `cropId`/`crop` plus `bushels`/`quantityBu` (789-816).
2. **Registration and availability.** Both registered in `logisticsToolEntries` and assembled into `TOOL_REGISTRY` (`registry.ts#TOOL_REGISTRY`, 844-905); admitted by `isAgentAdmitted`/`providerVisibleTools`/`exportToolSchemas` (962-970, 1157-1171); phase-filtered by `availableToolsForState` (1054-1088) — `settle_elevator` only in M/A/E, matrix in every phase.
3. **Handler.** `logistics.ts#settle_elevator` chain: derive ticket id (1435-1445) → replay guard (1449-1465) → lot lookup (1466-1472) → `assertLotSaleable` (1473-1483) → lien gate (1484-1495) → `NOT_AT_ELEVATOR` (1496-1533) → graded-shelf gate (1536-1547) → resolve `dest` (1548-1558) → `getBuyerStanding` + `buyerStandingBlock` (1559-1572) → `rankHaulDestinations` and realized price (1573-1595) → scale ticket/drying/shrink/mycotoxin/grade (1636-1753) → `settledLotPriceCents({counterpartyScore: buyerScore, deliveryMissPenaltyCents})` (1757-1794) → `applyReputationTermsToSettlement` (1811-1814) → `sellSpotLot`/ledger posting (downstream of 1865).
4. **Engine mutation.** One ledger posting and cash mirror derived from `accountBalanceCents`; a single elevator settlement row keyed by `elevatorSettlementTicketId`; inventory lot consumed; `recordBuyerSale` credits elevator standing at `logistics.ts:1964` after the sale.
5. **Scheduler/Night caller.** Delivery booking and haul are live work orders (`schedule_delivery`, `haul_load`); `applyDeliveryWindowMisses` in `market-system.ts#1023-1117` is called from Night at line 552 and moves `counterpartyStanding`, which `getBuyerStanding` reads. `selectElevatorBuyer` in `market-system.ts:1572` uses `buyerStandingBlock`.
6. **Persisted state and invariants.** `state.reputation.counterparties.elevator`, `extendedSystems.marketSalePaths.counterpartyStanding`, `programsState.funds['delivery_miss:<buyer>']`, `state.elevator.settlements[]`; validated by `assertStandingReloadRoundTrip` and the standing-duty invariant (`state/invariants.ts#assertStandingDutiesState`, 156).
7. **Observation or alert.** `get_elevator_matrix` rows; `Observation.sales.buyerStanding` (`observe-views.ts:1747-1766`, bounded at 4 rows by `SALES_SLICE_LIMIT` and pruneable by `SALES_SLICE_CHAR_BUDGET` — see `verification.md` secondary observations); `get_reputation` and `get_market_standing`.
8. **Ledger/NAV settlement.** Cash and inventory move in the settlement posting; NAV reflects the posted cash/receivables and the holding-basis overlay `environmentalQualityBreakdown` (`scoring.ts#computeNav`, 1032-1038).
9. **Exact source symbols.** `logistics.ts#{ELEVATOR_DAILY_BU_CAP, BUYER_BASIS_CENTS_PER_STANDING_POINT, deriveBuyerTerms, rankHaulDestinations, getElevatorMatrix, settle_elevator}`; `buyer-standing.ts#{getBuyerStanding, buyerStandingBlock, standingKeyForBuyer}`; `market-sale-paths.ts#settledLotPriceCents`; `elevator.ts#{applyReputationTermsToSettlement, elevatorSettlementWithReputation, elevatorSettlementTicketId}`; `scoring.ts#computeNav`.

**Evidence class:** source-verified. No runtime probe; no claim that a seeded dispatcher path succeeded.
