# Verification record — elevator-matrix farmer

> **Run context:** seed **not run**; `rulesetId realism_v1`; opening scenario `farm-year-1y` (`configId: standard`); horizon **365 days** (4 phases/day, 1,460 ticks). Audit date: 2026-12-29.

## Scope of verification

Source-only audit. No `bun test`, no full check chain, no live model provider, no fixed-seed public-dispatcher probe. Every technical claim is **source-verified** by reading the current tree; `committed-artifact` and `historical` evidence were not used for current status. No source, test, catalog, configuration or `lat.md/` file was modified.

## Documents read

- Root `README.md`, `CHANGELOG.md` (Unreleased head).
- `lat.md/`: `marketing-channels.md` (Elevator and freight; Direct channels; Speciality; Contracts), `crop-operations.md` (hauling/drying), `crops.md`, `events-markets.md`, `community-welfare.md` (counterparty reputation), `finance.md` (ledger, Night settlement, lender collateral), `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `lat.md`, `provenance-integrity.md`.
- Current source files (exact anchors below). No `plans/` or `deferred/` files were read.

## Source anchors resolved in the current tree

### Registry / schema path
- `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#exportToolSchemas`, `#availableToolsForState`, `#fallbackInputSchema`, `#mutationToolArgKeys`, `#readToolArgKeys`
- `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, `#TOOL_ARG_ALIASES`, `#toolStatusForCode`, `#ACCEPTED_TOOL_RESULT_CODES`, `#INFORMATIONAL_TOOL_RESULT_CODES`
- `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `#unsupportedToolArgs`
- `src/farmbench/runner/dispatcher.ts#invokeTool`, `#invokeToolCore`, `#envelope`, `#availableTools`
- `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, `#COMMON_TOOL_ARG_KEYS`, `#TOOL_ARG_KEYS_BY_NAME`, `#handlerArgSurfaceFor`, `#AUDITED_TOOL_ARG_KEYS`

### Elevator / logistics tools and engine
- `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries`, `#getElevatorMatrix`, `#haul_load`, `#schedule_delivery`, `#settle_elevator`, `#rankHaulDestinations`, `#scheduleHaulBooking`, `#bookedDeliveryBu`, `#receivingCapacityBu`, `#remainingReceivingBu`, `#receivingDestinationCapacities`, `#canonicalDeliveryDest`, `#deliverySlotsForDest`, `#deliveryWithinHours`, `#competitorQueueBuForDay`, `#unifiedReceivingQueue`, `#deriveBuyerTerms`, `#premiumChannelEligible`, `#haulDistanceKm`, `#engineBuyerTermsOverrides`, `#nextDeliveryId`
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`, `#hasDeliveryInfrastructure`, `#attemptedSpotPriceArgs`
- `src/farmbench/tools/registry/markets.ts#sell_product`, `#marketsToolEntries`
- `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor`
- `src/farmbench/tools/registry/markets-specialty.ts#settle_specialty_contract`
- `src/farmbench/tools/registry/market-channels.ts#sell_direct`, `#get_market_standing`
- `src/farmbench/tools/registry/community.ts#get_reputation`, `#deliver_to_coop`
- `src/farmbench/tools/registry/observe.ts#get_inventory`, `#observeToolEntries`
- `src/farmbench/tools/registry/observability.ts#get_storage_status`, `#get_field_status`
- `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries`
- `src/farmbench/tools/registry/foundation.ts#get_elevator_slots`
- `src/farmbench/engine/elevator.ts#ScaleTicket`, `#elevatorBuyerAlternatives`, `#selectElevatorBuyer`, `#elevatorQueueThroughput`, `#elevatorQueueWaitHours`, `#buildSettlementTicket`, `#destinationRealizedPriceCents`, `#elevatorSettlementWithReputation`, `#elevatorSettlementCents`, `#elevatorSettlementTicketId`, `#persistElevatorSettlement`, `#elevatorMoistureDisposition`, `#inspectionDefectReveal`, `#binGradeAfterMixing`, `#assertLotSaleable`, `#unifiedReceivingQueue`, `#unifiedQueueIdleCostCents`
- `src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder`, `#haulReceiptLotId`, `#hasHaulReceipt`, `#haulHandlingFeeCents`, `#haulLoadGate`
- `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`
- `src/farmbench/engine/crop-operations.ts#applyHaulWorkOrder caller`
- `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`
- `src/farmbench/engine/scheduler/capacity.ts#phaseCapacity`

### Markets / price / settlement authority
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `#gradeDiscountFromPriceCents`, `#qualityAdjustedPriceCents`, `#cropShareReservedQuantity`, `#haulReservedQuantity`
- `src/farmbench/engine/markets.ts#sellSpot`, `#sellSpotLot`, `#spotQuoteForLot`, `#marketPrice`
- `src/farmbench/engine/market-system.ts#createMarketSystem`, `#applyDeliveryWindowMisses`, `#deliveryMissPenaltyCents`, `#postMarketRealizedLoss`, `#deliveryEnforcementEnabled`, `#marketRealizedLossObservation`
- `src/farmbench/engine/direct-channels.ts#deliveryWindowStandingDelta`, `#clampStanding`, `#directCapacityRemaining`
- `src/farmbench/engine/lender.ts#lienSaleStatusForLot`, `#lienSaleGuard`, `#hasWarehouseReceipt`

### Reputation / standing
- `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `#getReputationScore`, `#adjustReputation`, `#recordSaleReputation`, `#recordDefaultReputation`, `#reputationPriceMultiplier`, `#reputationTermsMultiplier`
- `src/farmbench/engine/buyer-standing.ts#buyerStandingKey`, `#standingKeyForBuyer`, `#getBuyerStanding`, `#buyerStandingBlock`, `#recordBuyerSale`

### Observation / invariants / scoring / persistence
- `src/farmbench/engine/observe.ts#buildObservation`
- `src/farmbench/engine/observe-views.ts` `elevator` slice, `buildSalesObservationSlices`
- `src/farmbench/engine/observe-alerts.ts#scheduledDeadline`, `#namedDeadlines`
- `src/farmbench/engine/state/invariants.ts#assertElevatorSettlements`, `#ELEVATOR_RECEIVING_STRUCTURE_ID`
- `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun`
- `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks`
- `src/farmbench/engine/competitor-arena.ts` `SharedElevatorSlotState`, `#farmBookedUnits` mirror recomputation
- `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES` (all six delivery codes present)

## Provider schema snapshot (source-derived via `exportToolSchemas`)

| Tool | Declared properties (canonical) | Required |
|---|---|---|
| `get_elevator_matrix` | `action, lot_id, crop, quantity, bushels, quantity_bu, dest, destination` (hand-written; closed) | none |
| `haul_load` | generated per-domain/description set; includes `action, lot_id, field_id, bushels, qty, quantity, dest, destination, machine_id, operator_id, deliveryDay, enforceDelivery, …` | none |
| `schedule_delivery` | generated; includes `action, bushels, qty, deliveryDay, dest, destination, …` | none |
| `settle_elevator` | generated; includes `action, lot_id, quantity, quantity_bu, ticketId, inspect, priceCentsPerBu, basisCentsPerBu, premiumCentsPerBu, dest, enforceDelivery, …` | none |
| `sell_spot` | generated; includes `schedule_haul`, `truckId`, `lot_id`, quantity aliases, `signalRef`, `enforceDelivery`, … | none |
| `get_storage_status` / `get_inventory` / `get_field_status` / `get_profit_levers` / `get_market_standing` / `get_reputation` / `get_elevator_slots` | read schemas (see [01-orientation.md](01-orientation.md)); all phase `*` | none |

Alias normalization verified with a static script: `quantity_bu → quantityBu`, `lot_id → lotId` (+ `inventoryLotId`), `field_id → fieldId`, `schedule_haul → scheduleHaul`, `delivery_day → deliveryDay`, `crop_id → cropId`. No caller price/basis/premium is honoured by settlement.

## Evidence classes

| Claim | Evidence class | Basis |
|---|---|---|
| Tools, schemas, phases, registration, availability | source-verified | `TOOL_REGISTRY`/`exportToolSchemas`/`availableToolsForState` reads |
| Ranking arithmetic, capacity bands, freight/queue/drying math | source-verified | `logistics.ts`/`elevator.ts`/`freight.ts`/catalog JSON reads |
| Settlement arithmetic and reconciliation | source-verified | `settle_elevator` + `sellSpotLot` + `buildSettlementTicket` + `settlementCashReconciliation` |
| Missed-window Night posting and standing | source-verified | `market-system.ts` and `direct-channels.ts` |
| Reputation pricing live (V30-01) and matrix exposure (V30-02) | source-verified | `buyer-standing.ts` / `market-sale-paths.ts` / `getElevatorMatrix` |
| Decision that `sell_spot` bypasses delivery in `standard` | source-verified (static condition chain; no state execution) | `hasDeliveryInfrastructure` vs `deliveryEnforcementEnabled` |
| Economic viability of the persona | **not verifiable** | no fixed-seed 365-day run; see [07-profit.md](07-profit.md) |
| Runtime behaviour of any dispatcher path | **not re-probed** | operator authorisation not granted |

## What was checked against the four gates / integrity tests

- **Caller-trusted economics:** `settle_elevator` ignores caller price/basis/premium and echoes `ignoredArgs`; `sell_spot` rejects caller price args (`CALLER_PRICING_IGNORED`); `get_elevator_matrix` does not accept caller basis/premium; `settle_specialty_contract` and `sell_direct` ignore caller prices; `sell_product` redirects crop lots. **Pass.**
- **Unit/quantity integrity:** `haul_load` requires `lot.unit === 'bu'`; `assertLotSaleable` bushel-only block; `paidQuantity ≤ quantity` in `sellSpotLot`; `settle_elevator` `quantity = min(lot.quantity, quantityBu)`. **Pass.**
- **Duplicate ids/registrations:** single registration per tool; `nextDeliveryId`/`allocateWorkOrderId` monotonic; settlement ticket id derived from state; invariant rejects duplicate `ticketId`. **Pass.**
- **Gate parity across outlets:** shared `lotSettlementGuard`/lien/graded gates call sites located for elevator, spot, specialty, direct, coop, livestock; **one failure** — `sell_spot`'s private `hasDeliveryInfrastructure` breaks delivery-gate parity (EM-01).
- **Rejection/retry/recovery:** codes are specific and non-destructive; `OUT_OF_HOURS`, `SLOT_FULL`, `SLOT_REQUIRED`, `DELIVERY_REQUIRED`, `NOT_AT_ELEVATOR`, `PRECONDITION_FAILED`, `INSUFFICIENT_FUNDS` precede any state mutation; `SETTLEMENT_RECONCILIATION_FAILED` fails closed. **Pass** except EM-02 (`DELIVERY_SCHEDULED` misclassified).
- **Persistence across tick/phase/year:** settlement records, scheduled rows, counterparty standing and reputation live in `FarmState`; Night miss uses absolute days; `computeNav` reads the same persisted inventory. **Source-verified.**

## Open items / blockers

1. **No runtime probe.** A fixed-seed public-dispatcher run (e.g. `farm-year-1y`, `rulesetId realism_v1`, 365 days) is needed to turn the technical verdict from source-verified to runtime-probed and to measure persona economics. This requires explicit operator authorisation.
2. **EM-01 and EM-02 are High** and should be fixed before any economic measurement; EM-03/EM-04/EM-05/EM-06/EM-07 materially affect the loop.
3. `prior/` and `probes/` (if present in this report folder) were not modified; only the top-level report files named in the prompt were overwritten.

## Implementation verification (2026-12-31)

All fixed findings were verified with focused commands only (no full suite, no repo-wide type check, no build, no golden regeneration).

### Commands and results

| Command | Result |
|---|---|
| `bun test tests/unit/sales-tails-delivery.test.ts` | PASS — 8 pass / 0 fail (includes EM-01 ×2, EM-09) |
| `bun test tests/unit/sales-tails-delivery.test.ts tests/unit/agent-sales-readiness-v2-haul-booking-queue.test.ts` | PASS — 24 pass / 0 fail (adds EM-02, EM-04, EM-06, EM-07, EM-10) |
| `bun test tests/unit/agent-sales-readiness-v2-elevator-ticket.test.ts tests/unit/engine/buyer-standing-authority.test.ts` | PASS — 21 pass / 0 fail (adds EM-05; standing contract) |
| `bun test tests/unit/contractmarket-fixes-buyer-standing.test.ts tests/unit/engine/enh-slice-26b.test.ts` | PASS — 17 pass / 0 fail (EM-11 updated contract) |
| `bun test tests/unit/engine/v3-finance-wiring.test.ts` | PASS — 15 pass / 0 fail |
| `bunx biome check <touched src files>` | 0 new errors; 1 pre-existing format error at `src/farmbench/engine/observe-views.ts:3196` (not in this change) and pre-existing warnings |
| `bunx biome check <touched test files>` | PASS — 0 errors after `--write` on the touched test files |
| `lat check` (after editing `lat.md/marketing-channels.md`) | 262 pre-existing repo-wide diagnostics; none reference `ScaleTicket` or `marketing-channels` |

Touched files:

- Source: `src/farmbench/tools/registry/markets-tool-sell-spot.ts`, `src/farmbench/tools/registry-types.ts`, `src/farmbench/tools/registry/logistics.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/buyer-standing.ts`, `src/farmbench/engine/market-system.ts`, `src/farmbench/engine/elevator.ts`, `src/farmbench/tools/registry/market-channels.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/observe.ts`.
- Docs: `lat.md/marketing-channels.md` (removed expired `ScaleTicket` anchor).
- Tests: `tests/unit/sales-tails-delivery.test.ts`, `tests/unit/agent-sales-readiness-v2-haul-booking-queue.test.ts`, `tests/unit/agent-sales-readiness-v2-elevator-ticket.test.ts`, `tests/unit/engine/buyer-standing-authority.test.ts`, `tests/unit/contractmarket-fixes-buyer-standing.test.ts`, `tests/unit/engine/enh-slice-26b.test.ts`.

### Still not verified

- **Persona economics (365-day, fixed seed):** still not run; no profitability claim. All technical fixes are unit-test-verified, not runtime-dispatcher-year-probed.
- **Pre-existing failures seen but outside scope:** a circular import via `src/farmbench/runner/perturbation.ts` → `tools/registry.ts` breaks some tests that enter through `observe-views` (e.g. `tests/standing-pricing.test.ts`); and `observe-views.ts:3196` fails biome formatting. Both predate/are independent of the EM-01..EM-12 fixes.
