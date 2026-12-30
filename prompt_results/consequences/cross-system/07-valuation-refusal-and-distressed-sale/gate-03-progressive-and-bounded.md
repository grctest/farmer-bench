# Gate 3 — Progressive and bounded

**Verdict: Pass (bounded, integer cents) except the missing live distressed-sale path
(F5).** Moisture/dry-down, grade decay, mycotoxin, bin mixing, delivery-miss standing and
debt/age all increase under published constants and clamps; forced liquidation is bounded
but only applied to the scoring basis.

## Trace tuples

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | `manage_storage` (dry_batch/split), `sell_spot`, `settle_elevator`, `sell_direct`, `schedule_delivery`, `haul_load`, `end_day`, `send_to_processing`, `record_ancillary_income` |
| Registration / availability predicate | `availableToolsForState`; Night-only internal passes |
| Handler | `storage.ts`, `markets-tool-sell-spot.ts`, `logistics.ts`, `market-channels.ts`, `livestock/registry-livestock-depth.ts` |
| Engine mutation | `elevator.ts#elevatorMoistureDisposition` (`accept`/`dry`/`reject`), `#wetLotSettlementAdjustment`, `#elevatorQueueCost`/`#unifiedQueueIdleCostCents`, `#gradeDiscountFromPriceCents`; `drying.ts#mycotoxinRiskIndex`; `elevator.ts#binGradeAfterMixing`; `market-system.ts#applyDeliveryWindowMisses`; `livestock-processing.ts#applyLateSaleDiscountCents`, `#processorCapacityGate`; `machinery.ts#auctionRealisedGrossCents` |
| Scheduler / Night caller | Night phase in `market-system.ts` (wet holding, storage loss, silo heating, delivery misses, limit fills); `scheduler/carry-over.ts#autoResumeDecision` (cancel cap) |
| Persisted state | moisture/shrink `paidQuantityBu`, grade, `mycotoxinRiskIndex`/`sampleGradeSuspected` (derived), `counterpartyStanding` (clamped 0–100, default 70), `scheduled` removal, machinery condition/hours/age, `processorSlotLedger` usage |
| Observation / alert | `sales.saleableLots` (gradeDiscountRate, moisture, mycotoxinRiskIndex, wetHoldingHours, dockagePct), `gradeDiscountLadder`, `mycotoxinSuspect`, wet-holding notices, `namedDeadlines`, `forcedWindowDeadline` |
| Recovery action | `manage_storage action:dry_batch` (drying fee + scale shrink), `sample_lot` (regrade), `record_chain_audit`, wait out withdrawal, `repair_machine` |
| Buyer / disposal gate | `assertLotSaleable` (>22% corn is a hard reject), `settledLotPriceCents` (DON/germination/bruise/severe moisture caps), `livestockSaleGate` (withdrawal/standstill/quarantine), `lienSaleGuard` |
| Ledger / NAV settlement | Every deduction is integer cents and printed as a ticket line (`buildSettlementTicket`); `assertLedgerBalanced`; `computeNav` marks at market; delivery losses via `postMarketRealizedLoss` |
| Exact source symbol(s) | `src/farmbench/engine/elevator.ts#elevatorMoistureDisposition`, `#elevatorDryingFeeCents`, `#elevatorScaleShrink`, `#buildSettlementTicket`, `#elevatorQueueCost`, `#binGradeAfterMixing`; `src/farmbench/engine/drying.ts#mycotoxinRiskIndex`; `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses`, `#DELIVERY_MISS_PENALTY_CENTS_PER_BU`; `src/farmbench/engine/livestock-processing.ts#PROCESSOR_LATE_SALE_DISCOUNT_SHARE`; `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` |
| Evidence class | `source-verified` |

## Published bounds verified in source

- Corn handling profile (`grain-handling` catalog): `elevator_drying_gate_pct` 15,
  `elevator_severe_moisture_pct` 22, drying fee 4–8 c/bu/point, shrink 1.3–1.4%/point.
- Grade haircuts: `GRADE_DISCOUNTS` (e.g. `heat_damaged` 0.30, `sprout_damaged` 0.25,
  `smoke_damaged` 0.35, `sample` 0.15, `cull` 0.65, `processing` 0.60); unknown grade and
  `_downgraded` labels → `DEFAULT_GRADE_DISCOUNT` 0.05.
- Bin mixing: 0 below 2% spread, else `min(25%, (spread−2)×4%)` docked and one ladder step
  down (`BIN_GRADE_LADDER`).
- Delivery miss: 8 c/bu (`DELIVERY_MISS_PENALTY_CENTS_PER_BU`), standing delta −5..−15
  (max −15) with `clampStanding` 0..100.
- Processor: daily capacity bounded by `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD` = 500 and
  `PROCESSOR_CAPACITY_HEAD_SHARE` = 0.6 of herd head; late-sale discount 5%.
- Auction: machinery noise ±10% (`AUCTION_MARKET_NOISE_PCT`), commission 3%, transport
  15,000¢, failed reserve fee 7,500¢; livestock auction commission 200 bps + 150¢/head.
- Forced liquidation: `FORCED_LIQUIDATION_HAIRCUTS` (inventory 0.85, machinery 0.75,
  structures 0.5, land 0.9, livestock/apiary 0.85, growing/perennial 0.85).

Outcome: **Pass** on boundedness; **Partial** on distressed timing because the only
forced-liquidation effect is scoring (`forcedLiquidationNav`, F5).
