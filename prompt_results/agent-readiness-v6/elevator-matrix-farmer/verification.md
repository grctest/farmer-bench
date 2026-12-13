# Verification - elevator-matrix farmer

## Fixed setup

- Seed: 42
- Ruleset: `realism_v1` (`src/farmbench/engine/run-config.ts:241`)
- Opening scenario: `farm-year-1y` (`src/farmbench/runner/scenario-library.ts:78`)
- Horizon: 365 days
- Runtime: **not re-probed**; no dispatcher probe authorized.

## What was verified (source-verified)

- Registry/schema path: `TOOL_REGISTRY`, `providerVisibleTools`,
  `exportToolSchemas`, `availableToolsForState`, `validateToolArgs`,
  `normalizeToolArgKeys`, `invokeTool` (`registry.ts`, `dispatcher.ts`,
  `tool-validation.ts`, `registry-types.ts`).
- Tools: `get_elevator_matrix`, `get_storage_status`, `get_field_status`,
  `get_inventory`, `get_profit_levers`, `schedule_delivery`, `haul_load`,
  `sell_spot`, `settle_elevator`, `get_market_standing`, `get_reputation` -
  each registered once.
- Ranking/booking: `rankHaulDestinations`, `scheduleHaulBooking`,
  `bookedDeliveryBu`, `receivingDestinationCapacities`,
  `remainingReceivingBu`, `withFarmSlotReservation`,
  `competitorQueueBuForDay`, `elevatorBuyerAlternatives`,
  `destinationRealizedPriceCents`.
- Settlement: `settle_elevator` handler end-to-end read, `buildSettlementTicket`,
  `elevatorMoistureDisposition`, `inspectionDefectReveal`,
  `settledLotPriceCents`, `gradeDiscountFromPriceCents`, `sellSpotLot`,
  `lienSaleGuard`/`lienSaleStatusForLot`, `elevatorSettlementWithReputation`,
  `applyReputationTermsToSettlement`.
- Misses/reputation: `applyDeliveryWindowMisses`,
  `DELIVERY_MISS_PENALTY_CENTS_PER_BU`, `deliveryMissKey`,
  `recordSaleReputation`, `getReputationScore`, `getBuyerStanding`,
  `recordBuyerSale`.
- Durability: `advanceWetHoldingClocks` (called by the market system at
  `market-system.ts:531`), `computeNav`, `scoreFarmRun`, invariant call sites.
- Sale outlets: `sell_spot`, `sell_direct`, `sell_product` redirect,
  `settle_specialty_contract`.

## What was not verified

- No runtime probe, no 365-day run, no tests (batch rules forbid the full suite).
- `settle_specialty_contract` and the deep direct-channel settlement were
  checked at their gate/authority call sites, not fully read line by line.
- `buildSettlementTicket` internals were read only via its callers' inputs.
- Persona profitability: **not established**.
- `lat check` was not run: batch rules forbid the full check chain and the
  `lat` binary is not installed here.

## Queries used

- grep `rankHaulDestinations|scheduleHaulBooking|bookedDeliveryBu|elevatorBuyerAlternatives|destinationRealizedPriceCents`
- grep `elevatorQueueThroughput|elevatorQueueWaitHours|buildSettlementTicket|elevatorSettlementWithReputation|elevatorMoistureDisposition|inspectionDefectReveal`
- grep `settledLotPriceCents|gradeDiscountFromPriceCents|sellSpotLot|lienSaleGuard|lienSaleStatusForLot`
- grep `createMarketSystem|applyDeliveryWindowMisses|deliveryMissPenaltyCents|recordSaleReputation|getReputationScore`
- grep `advanceWetHoldingClocks|farmBookedUnits|delivery_miss`
- reads: `logistics.ts:140-610,780-1420,1390-2130`,
  `markets-tool-sell-spot.ts:100-700`, `market-channels.ts:465-840`,
  `market-sale-redirect.ts` (full), `lender.ts:846-960`,
  `market-system.ts:400-570,1000-1130`, `buyer-standing.ts:1-200`,
  `elevator.ts:1276-1387`, `observe-views.ts:1510-1545`,
  `competitor-arena.ts:120-160`, `market-sale-paths.ts:600-660`.

## Evidence summary

| Claim | Class |
|---|---|
| All persona tools registered once | source-verified |
| Ranking uses engine buyer terms, no caller overrides | source-verified |
| Settlement rejects caller prices, uses engine lot price | source-verified |
| Lien gate shared by elevator/spot/direct | source-verified |
| Replay guard + cash reconciliation | source-verified |
| Miss window posts cash penalty and standing drop | source-verified |
| Capacity truth split across readouts (E30-R1) | source-verified |
| Booking-selection ambiguity (E30-R2) | source-verified |
| Slot mirror drift (E30-R2b) | source-verified |
| Preview ticket incomplete (E30-R3) | source-verified |
| Miss fund cleared same Night (E30-R4) | source-verified |
| Persona profitability | not established |
