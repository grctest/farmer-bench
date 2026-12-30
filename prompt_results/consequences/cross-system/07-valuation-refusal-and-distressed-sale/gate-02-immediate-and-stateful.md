# Gate 2 — Immediate and stateful

**Verdict: Pass.** The first effect of each degradation/encumbrance is a persisted state
field that a buyer gate reads; refusal paths leave state unchanged, and acceptance paths
mutate inventory/cash exactly once.

## Trace tuples

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | The sale/recovery tools from Gate 1; the state mutation caused by `harvest_field`, `manage_storage`, `manage_livestock`, `send_to_processing`, `pledge_collateral`, `appeal_contract_default` |
| Registration / availability predicate | Registered definitions in `TOOL_REGISTRY`; state/domain filtered by `availableToolsForState` |
| Handler | `markets-tool-sell-spot.ts` (`sell_spot`), `logistics.ts` (`settle_elevator`), `market-channels.ts` (`sell_direct`), `markets-specialty.ts` (`settle_specialty_contract`), `livestock/registry-livestock-sales.ts` (`sell_product`), `livestock/registry-livestock-depth.ts` (auction / processor delivery), `storage.ts#manage_storage`, `machinery-auction.ts`, `finance.ts#record_ancillary_income` |
| Engine mutation | `postLedgerEntry` + `sellSpotLot` (inventory decrement, cash, crop_sales); `recordBuyerSale` (reputation); `lotConsumptionBlock`/`lotGradeHoldQuarantineBlock` read `quarantined`, `lotHoldUntilTick`, `residueTestResult`, `refusalReason`; `assertLotSaleable` reads `moisturePct`; `livestockSaleGate` reads `clinicalSick`, `treatments`, `disease`, `quarantineUntilDay`, `movements`; `applyDeliveryWindowMisses` writes `counterpartyStanding`, removes booking, posts loss |
| Scheduler / Night caller | `market-system.ts` Night phase calls `applyDeliveryWindowMisses`, `settleDueProcessing`, wet-bin/silo heating; `scheduler/carry-over.ts` cancels past-cap paused orders (`autoResumeDecision`) |
| Persisted state (first effect) | `inventory[].moisturePct`, `.grade`, `.quarantined`, `.lotHoldUntilTick`, `.refusalReason`; `livestock[].treatments`, `.clinicalSick`, `.disease.quarantined`; `programsState.applications` markers (`COLLATERAL_PLEDGE_PREFIX`, `LIEN_PAYOFF_PREFIX`, `LIEN_RELEASE_PREFIX`); `extendedSystems.marketSalePaths.blacklistedBuyers`, `.counterpartyStanding`; `elevator.settlements`; `machineAuctions[].status` |
| Observation / alert | `buildObservation` (`alerts`, `sales.saleableLots`, `buyerStanding`, `storage`), `observe-alerts.ts` (`blacklist`, `biosecurity:standstill`, wet holding, `forcedWindow`), `get_food_safety_status` |
| Recovery action | See Gate 7; all recovery tools read the same persisted field they clear |
| Buyer / disposal gate | `buyerStandingBlock` (reads blacklist/standing), `lotConsumptionBlock`, `livestockSaleGate`, `lienSaleGuard`; `disposeRefusedLot` reads `lotGradeHoldQuarantineBlock` before posting |
| Ledger / NAV settlement | Immediate settlement posts via `postLedgerEntry`; refusals do not post anything except the deterministic evasion fine (`postEvasionFine`) and nighttime delivery-miss loss |
| Exact source symbol(s) | `src/farmbench/engine/elevator.ts#assertLotSaleable`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/food-safety.ts#lotGradeHoldQuarantineBlock`, `#lotConsumptionBlock`, `#sharedOutletLotBlock`; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; `src/farmbench/engine/lender.ts#lienSaleGuard`; `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses` |
| Evidence class | `source-verified` |

## State first-effect examples

- **Moisture:** `lot.moisturePct` 24 makes `elevatorMoistureDisposition` return `reject`;
  `assertLotSaleable` returns the gate descriptor and the handler returns `ELEVATOR_REJECTED`
  without calling `sellSpotLot` (state hash unchanged).
- **Grade:** `lot.grade = 'heat_damaged'` makes `settledLotPriceCents` apply the canonical
  `0.30` haircut via `qualityAdjustedPriceCents`, and `buildSettlementTicket` emits a
  `grade_discount` line.
- **Withdrawal/quarantine:** `herd.treatments[].startedTick + withdrawalTicks` is
  evaluated by `livestockSaleGate`; refusal returns before `removeHeadAndValue`.
- **Buyer standing:** a forward default mutates `blacklistedBuyers` and
  `counterpartyStanding`; `buyerStandingBlock` returns `BUYER_SUSPENDED` before any quote
  on spot/elevator/direct/co-op/processing/haul/limit.
- **Lien:** `applications` carries `COLLATERAL_PLEDGE_PREFIX`; `lienSaleGuard` returns
  `SALE_REQUIRES_LIEN_RELEASE` before ledger posting.

Outcome: **Pass** for immediate stateful gating; the known failures in F1–F4 are
classification/outlet-consistency defects, not missing immediate state effects.
