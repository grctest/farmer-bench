# Stage 5 — Planting identity: no cross-crop alias

**Result: fully functional for seed lots; plug lots are rejected by design
(FLW-01).** Gates: **E/R/X/F/O/S/P pass** for the seed path.

## Evidence matrix

| Claim | Exact source symbol | Class |
|---|---|---|
| `requireSeedInventoryForPlantOrder` validates whole-number `seedUnits`, non-empty `cropId`, and availability of lots whose `productId` equals `seed-<cropId>` (or `seed-<cropId>::variety`) | `engine/input-market.ts#requireSeedInventoryForPlantOrder` (1421–1483), `#seedLotsForPlantOrder` (1379–1393) | source-verified |
| A named `seedLotId` is checked against the exact `seed-<cropId>` id; a plug or oilseed lot is refused with `VALIDATION_ERROR` reason `seed lot is not seed-<cropId> seed` | `tools/registry-work-order-planting.ts` (1194–1207) | source-verified |
| Consumption is at-most-once per work order via `extendedSystems.inputMarketSeedConsumption.workOrderIds` | `engine/input-market.ts#consumeSeedInventoryForPlantOrder` (1489–1537) | source-verified |
| Gate is live at both booking and dispatch | `tools/registry-work-order-planting.ts` (1615, 1673, 2180, 2199); `engine/scheduler/index.ts#runScheduler` (1448) | source-verified |
| Refusal returns `INSUFFICIENT_INVENTORY` with `enablingTool: 'order_input'` | `engine/input-market.ts#requireSeedInventoryForPlantOrder` (1458–1470) | source-verified |
| `SEED_BUSHEL_CROP` contains no flower id, so no bushel-rate substitution for flowers | `catalog/seed-populations.ts#SEED_BUSHEL_CROP` (89–98) | source-verified |
| `waterStressCropIdFor` returns `cut_flowers`/`sunflower_flowers` as their own Ky groups, not oilseed `sunflower` | `engine/yield.ts#waterStressCropIdFor` (226–249) | source-verified |
| `flower-contract.ts#isFlowerCropId` uses the closed two-id flower set, rejecting oilseed `sunflower` | `engine/flower-contract.ts#isFlowerCropId` (67–69) | source-verified |
| Trait/refuge identity check: `seedLotPlantingEligibility` refuses an unlicensed saved trait lot; `refugeOrderGate` echoes caller refuge acres and checks persisted seam (20%) | `tools/registry-work-order-planting.ts` (1180–1193); `engine/input-market.ts#refugeOrderGate` (1253–1333) | source-verified |

## Complete trace

- **Public tool/action and schema.** `create_planting_work_order` / `plant_field` (`registry-work-order-planting.ts`), with `cropId`, `seedUnits`, `seedLotId`, `varietyId`, `targetPopulationPerAcre`, planter settings; schema keys recorded in `input-schema-fallbacks.ts`.
- **Registration and availability.** `fieldWorkToolEntries` plus work-order variants; `M/A` phase; binding via `maybeActivateCropWorkOrder` (`requireRunnable`) and the scheduler.
- **Handler → engine mutation.** Before binding, `requireSeedInventoryForPlantOrder` gates the lot; when bound, `consumeSeedInventoryForPlantOrder` draws down matching lots and stamps the work-order id on the seed-consumption seam. A named lot whose `productId` is not `seed-<cropId>` is refused. `applyPlantCompletion` then creates the stand.
- **Scheduler/Night caller.** `scheduler/index.ts#runScheduler` re-checks `requireSeedInventoryForPlantOrder` via `consumeSeedInventoryForPlantOrder` at dispatch and emits `SEED_INVENTORY_SHORTFALL` with `order_input` if seed is unavailable; the order stays queued.
- **Persisted state and invariants.** `inventory` quantities, `inputMarketSeedConsumption.workOrderIds`, `seedSettled` flag on `effectData`, stand `seedQuality`/`populationFactor`.
- **Observation/alert.** `inputMarketObservation` emits `SEED_INVENTORY_SHORTAGE` per active plant order naming the required `productId` and enabling tool (stage 8); wrong-crop lot refusal is specific and non-destructive.
- **Ledger/NAV settlement.** Seed expense posted at most once keyed by `seedSettled` + consumption seam (stage 6).
- **Exact source symbols.** As in the evidence matrix.

## Alias check (explicit)

- `sunflower` oilseed lot cannot plant `sunflower_flowers`: lot product id
  `seed-sunflower` ≠ `seed-sunflower_flowers` → refused.
- A generic seed lot cannot plant either flower crop: exact `seed-<cropId>`
  match only.
- No bushel or oilseed Ky substitution: `SEED_BUSHEL_CROP` and
  `waterStressCropIdFor` keep flower ids separate.
- `plug-*` lots are **not** admitted by `seedLotsForPlantOrder`; this is the
  FLW-01 core-loop blocker, not an alias defect.
