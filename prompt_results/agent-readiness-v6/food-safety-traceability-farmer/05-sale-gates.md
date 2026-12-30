# Stage 5 — Sale gates

## Scope

Compare `manage_livestock action=sell`, `sell_product`, `send_to_processing`, processor queues, direct/finished-good sales, and grain inspection; verify withdrawal, quarantine, standstill, movement-certificate, traceability, and failed-test parity in execution order and settlement.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass (source-verified) | All outlets registered: `sellLivestock` (`manage_livestock action=sell`), `sell_product` and `send_to_processing` (`marketsToolEntries`), `sell_direct`/`sell_spot`/`settle_elevator` (`market-channels`/`logistics`), `sellFinishedGoodLot` (`markets.ts`). |
| Reachable | Pass (source-verified) | `sell_product` gated by livestock/apiary/processed inventory; `send_to_processing` requires livestock; finished-good sale requires a `processed_*` lot and a batch. |
| Executed | Pass (source-verified) | Each outlet calls the shared gate helpers synchronously before cash/inventory mutation. |
| Effective | Partial (source-verified) | Withdrawal/quarantine/standstill/certificate parity is real; finished-good withdrawal can miss post-processing treatment (H-37-1); clean-herd milk is blocked by species-wide withdrawal (F-07). |
| Observable | Pass (source-verified) | Rejections carry codes, enabling tools, remaining ticks/certificates; `sellProduct` echoes `residueTest` and `lotLineage`. |
| Settled/durable | Pass (source-verified) | Sales settle once through the ledger; `sellSpotLot`/processor scheduled receivables settle; `settleDueProcessing` posts payment/write-off once. |
| Repeatable | Pass (source-verified) | Once-keys prevent duplicate posting; replay of a residue outcome reads the persisted result. |

## Shared live-animal gate

`src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` is the single authority. Execution order (source-verified):

1. `isClinicallySick` → `CLINICAL_SICK` (never cleared by caller labels).
2. `workingAnimalNotSaleable` → `WORKING_ANIMAL_NOT_SALEABLE`.
3. `arrivalStandstill` → `STANDSTILL_BLOCK`.
4. `herdQuarantined` / `quarantineUntilDay` / active material-vector episode / pending marker → `QUARANTINE_BLOCK`.
5. disease standstill/control zone (herd, active zone, farm `diseaseControlZones`) → `STANDSTILL_BLOCK`/`CONTROL_ZONE_BLOCK`.
6. `saleGateForHerd(...)` treatment withdrawal → `WITHDRAWAL_BLOCKED` / `COHORT_MIXED_WITHDRAWAL` with remaining ticks and blocking treatment id.
7. deadstock → `DEADSTOCK_NOT_SALEABLE`.
8. `certificateForHerd` → `CERTIFICATE_REQUIRED`.
9. broiler maturity → `IMMATURE_BATCH` (49-day floor, 90% of market weight).
10. evidence-based evasion fine via `postEvasionFine` (`UNREPORTED_MOVEMENT_EVASION_FINE_CENTS` = 25,000, once per movement).

Called by `manage_livestock action=sell` and `cull_livestock` through `src/farmbench/tools/livestock/registry-livestock.ts#liveHeadSaleGateBlock`, by `send_to_processing`, and by the live/poultry sale paths.

## Product sale gate

`sell_product` (`src/farmbench/tools/registry/markets.ts`) → finished goods: `sellFinishedGoodLot`; livestock products: pre-persist residue test then `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`.

`sellLivestockProduct` order (source-verified):

1. echo/deny caller price args (`INVALID_SALE`) and quality overrides.
2. resolve product; `honey_extracted` → `apiarySaleBlocked` first.
3. `lotFoodSafetyBlock` (quarantined/feed-safe) → `LOT_QUARANTINED`/`FEED_SAFETY_HOLD`.
4. `lotSettlementGuard` (lien, graded/hold, byproduct).
5. quantity/available inventory; catalog price via `settledLotPriceCents`; refusal → `LOT_REFUSED` with disposal.
6. `antibioticScreenPositive` for milk → `ANTIBIOTIC_SCREEN_POSITIVE`.
7. `residueTestRequired` untraceable lots → `TRACEABILITY_INCOMPLETE`.
8. lineage withdrawal block `livestockLotWithdrawalBlock` (raw residue-tested products) → `WITHDRAWAL_ACTIVE` / `TRACEABILITY_INCOMPLETE`.
9. residue test across saleable lots → `RESIDUE_REJECTED` + once-keyed fine/violation.
10. certification sale resolution (`resolveCertificationSale`).
11. milk-specific gates (`sharedOutletLotBlock`, `milkOutletBlock`, `milkAndBlock`) → `LOT_BLOCKED`/`MILK_HOLD`/`SCC_DUMPED`/`COOLER_FAILURE`/`WITHDRAWAL_BLOCKED`; then welfare, honey buyer standing, certification premium and settlement.
12. sale posts ledger, reduces inventory and herd output; response echoes `residueTest`/`lotLineage`.

## Finished-good sale gate

`src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate` returns `EXPIRED_PRODUCT`, `TRACEABILITY_INCOMPLETE` or `WITHDRAWAL_ACTIVE`. Consumed by:
- `src/farmbench/tools/registry/markets.ts#sellFinishedGoodLot` (called from `sell_product`),
- `src/farmbench/tools/registry/market-channels.ts` (`sell_direct`),
- `src/farmbench/tools/registry/markets-specialty.ts`,
- `src/farmbench/engine/market-system.ts` (market lot gate),
- `src/farmbench/engine/community.ts` (donation outlet).

`finishedGoodSaleGate` checks `batch.spoiled`, effective shelf life vs current ordinal, `batch.sourceLotId`/`traceabilityComplete`, `batch.sourceWithdrawalUntilTick`, and `matchingWithdrawalActive` with `sourceHerdIds` taken from `sourceLot.sourceHerdId` only (**H-37-1**).

## `send_to_processing` and processor queues

- `src/farmbench/tools/registry/markets.ts` `send_to_processing`: buyer standing/contract review → `livestockSaleGate` → feedlot readiness → processor capacity/slot plan → head removal, receivable schedule and a `processing` scheduled item (`processorPickupFromSale`).
- Processor settlement: `src/farmbench/engine/market-system.ts#settleDueProcessing` → `settleProcessingItems` posts `PROCESSING-PAYMENT` and, on a missed pickup, writes off the receivable once (`PROCESSING-MISSED-PICKUP:${id}:${missCount}`). Called from the Night pipeline.

## Grain inspection

- `src/farmbench/engine/elevator.ts#inspectionDefectReveal` (seeded, lot/day stable) is invoked at elevator settlement in `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries` (revealed defect downgrades the grade) and by the read-only `quote_elevator_inspection` (which publishes the probability/expected dockage but not the revealed outcome).
- `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses` and `settleDueProcessing` settle missed windows/receivables once.

## Defects

- **H-37-1 (High):** finished-good gates can miss a post-processing treatment withdrawal because collected raw lots carry only `origin.herdId`.
- **F-06 (Medium):** `sellLivestockProduct` computes the milk withdrawal block from `welfareHerds` (every herd of the species) rather than the lot's schedule, so a treated unrelated dairy herd blocks a clean herd's milk lot after the lineage block already allowed it.
- **F-02 (Medium):** `get_food_safety_status` lot blocks disagree with these gates.

## Stage verdict

**Partially functional.** Outlet parity for the main gates is largely wired (M-37-3 re-verified), but the finished-good lineage hole and milk species-wide over-block leave the "never-blocked" promise unmet.

