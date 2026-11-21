# Stage 5 — Harvest and storage

## Intended behavior

Harvest settles biological yield into graded, moisture-priced inventory lots that are dried and stored before sale. `lat.md/crops#Yield and harvest` says yield derives from `yieldPotentialPerAcre × cumulativeQuality` and harvest grade/moisture/dockage come from `harvest.ts#harvestGrade` (`:80`) and moisture helpers; `lat.md/crop-operations#Hauling and storage`, `#Quality grading`, `#Valuation and moisture` cover drying (`drying.ts#estimateDrying`, `PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR`), bin prep/spoilage (`storage-logistics.ts#storageCapacityAvailable:94`), and lot creation (`harvest.ts#harvestToInventory`). `lat.md/marketing-channels#Elevator and freight` warns that the `elevator.ts` grade table is a **legacy lookup, not the live settlement path** — the live path is the rate-based `market-sale-paths.ts#gradeDiscountFromPriceCents`.

## What works now

- Harvest work orders settle through `applyCropWorkOrderCompletion` (`src/farmbench/engine/crop-completion.ts:1160`), creating graded lots with `moisturePct`, `grade`, and `valueCentsPerUnit`; yield/grade/quality factors are applied (`crops.md#Yield and harvest`, `harvest-moisture.ts`).
- **F-08 is FIXED:** `sell_spot` resolves a lot's settled value via `settledLotPriceCents` (`src/farmbench/tools/registry/markets.ts:42,442-452`; `market-sale-paths.ts#settledLotPriceCents:104`), so grade/drying/quality factors reach cash and caller prices cannot mint revenue.
- **F-09 is FIXED:** the grade table `GRADE_DISCOUNTS` covers emitted grades including `high moisture` (0.12), `light test weight` (0.08), `malting`, `feed`, `smoke_damaged`, etc., with a safe `DEFAULT_GRADE_DISCOUNT = 0.05` (`src/farmbench/engine/market-sale-paths.ts:21-43`).
- **N-02 is FIXED:** `dryGrainLot` (`src/farmbench/engine/drying.ts:218-256`) now recomputes `grade: grainGradeAfterDrying(lot.grade, estimate.targetMoisturePct)` at `:244` instead of copying the stale grade. A dried lot no longer keeps a `high moisture` discount.
- `store_grain`, `manage_storage` (incl. `dry_batch`), `store_root_crop` are registered (`storage.ts:232,1002,1283`); `manage_harvest` logistics (grain-cart/custom-crew/straw) is registered (`crop-operations.md#Harvest logistics`).
- **N-01 is FIXED:** the reference scripted driver now dries wet lots and sells with `scheduleHaul:true` (`src/farmbench/runner/scripted.ts:563-595`). Seed-1 `scripted_farm_year` probe reports `choresRejected: 0` (v1/v2 had `rejectedCropLots: 1`), so grain actually settles in that driver.

## What is broken or missing now

- **F-10 (High, FIXED at sale time with residual): the moisture gate previously blocked naive sale with no recovery hint.** Current source shows the `ELEVATOR_REJECTED` result at `src/farmbench/tools/registry/markets.ts:363-376` now includes `enablingTool:'manage_storage'`, `action:'dry_batch'`, and `targetMoisturePct` (derived from the drying gate, default 15). The agent-facing dead-end is resolved. Residual: `get_crop_guide` still does not surface predicted field harvest moisture early (stage 1), so drying must be discovered at sale time.
- **F-18 (Low, still-open): dead/duplicate helpers remain.** `src/farmbench/engine/drying.ts:254-256` keeps `dryGrainBatch`/`dryBatch` aliases; `gradeDiscountCents` is duplicated between `elevator.ts:267` and `market-sale-paths.ts` (also N-05). Hygiene only — the live path is unambiguous.
- No functional defect remains in the yield → grade → moisture → inventory → drying → storage settlement chain this pass.

## Exact fixes

1. Close F-10 residual by adding a bounded predicted-harvest-moisture field to `get_crop_guide`/`get_field_status` from `harvest-moisture.ts#estimateFieldHarvestMoisturePct`, so the agent can pre-plan `dry_batch` capacity.
2. F-18/N-05: remove dead aliases (`drying.ts:254-256`, `elevator.ts:267`) after confirming no external consumers via `api-manifest.json` and public barrels.
3. Add a regression test that a dried lot (`dryGrainLot`) sells for at least as much as a clean lot of the same crop, locking in F-08/F-09/N-02 together.
