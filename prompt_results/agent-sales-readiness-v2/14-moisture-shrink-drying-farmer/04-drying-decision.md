# Stage 4: Drying decision

## Scope

Call `estimateDrying` and `grainGradeAfterDrying`; do they change the lot's state, grade and eventual price?

## Docs consulted

- `lat.md/crop-operations.md#Hauling and storage` — `estimateDrying`, `planDryerBatch`, `dryGrainLot` and the drying queue.
- `lat.md/crop-operations.md#Valuation and moisture` — storage quality and aeration.
- `lat.md/enterprise-economics.md#Chains and sale paths` — the settlement authority.

## What works (`source-verified` + `runtime-probed`)

- `estimateDrying` is reachable from the public surface through `manage_storage` with `action: "estimate"` ([storage.ts:2408](/workspace/farmer-bench/src/farmbench/tools/registry/storage.ts:2408)) and through the `storage.drying` observation slice ([observe-views-slices.ts:621](/workspace/farmer-bench/src/farmbench/engine/observe-views-slices.ts:621)). It computes dry-matter-preserving shrink, cost, hours and fuel; it does not mutate state.
- `manage_storage` `action: "dry_batch"` uses the same helper and mutates the lot through `dryGrainLot` ([storage.ts:1196-1560](/workspace/farmer-bench/src/farmbench/tools/registry/storage.ts:1196), [drying.ts:865](/workspace/farmer-bench/src/farmbench/engine/drying.ts:865)). It charges cash for the drying fee plus fuel and records a `dryingBatches` row.
- Seed-1 probe, 1,000 bu corn at 20% dried to 13%:
  - `dry_batch` → `OK`, `costCents: 6,000`, `fuelCostCents: 70,119`, `outputQuantityBu: 919.54`, `shrinkBushels: 80.46`, `moisturePointsRemoved: 7`, cash delta **−76,119c**.
  - Lot after: `quantity: 920`, `moisturePct: 13`, `grade: "US No. 2"`, `dryingFeePaidCents: 6,000`.
  - Subsequent `sell_spot`: `priceCentsPerUnit: 460` (effective 451), paid 920 bu, `dryingFeeCents: 0`, `dryingFeeStatus: "not_required"`, cash +413,883c. Total route cash: **337,764c**.
- The grade upgrade from `"high moisture"` to `"US No. 2"` does reach eventual price: wet effective price 405c vs dried effective price 451c (`runtime-probed`).

## What is broken or missing

1. **`grainGradeAfterDrying` never reaches US No. 1 for corn.** The helper is documented as “A lot dried inside the crop's published safe band reaches US No. 1” ([crop-quality.ts:2996-3018](/workspace/farmer-bench/src/farmbench/engine/crop-quality.ts:2996)), but every caller passes `safeMoistureMaxPct` only for sorghum:
   - `drying.ts:945` — `lot.productId === 'sorghum' ? safeMaxPct : undefined`
   - `storage.ts:1408` and `1684` — same sorghum-only condition
   Probe: `grainGradeAfterDrying('high moisture', 13, undefined)` → **"US No. 2"**; `grainGradeAfterDrying('high moisture', 13, 15)` → **"US No. 1"**. Dried corn sits inside the catalog safe band (13–15%) but is docked 2% for life.
2. **The observation and `dry_batch` default to the safe-minimum 13% target, which is the losing route at seed 1.** The `storage.drying` row recommends `targetMoisturePct: 13` ([observe-views-slices.ts:621-647](/workspace/farmer-bench/src/farmbench/engine/observe-views-slices.ts:621)) and `dry_batch` defaults to `safe_storage_moisture_pct.min` ([storage.ts:1300-1304](/workspace/farmer-bench/src/farmbench/tools/registry/storage.ts:1300)). Probe comparison:
   - Dry to 13% then sell: total **337,764c** → worse than selling wet (346,779c on `sell_spot`).
   - Dry to 15% then sell: total **366,165c** → +19,386c over wet.
   - Dry to 15% then `settle_elevator`: total **367,226c** → +19,563c over wet settle.
   The agent has to override `targetMoisturePct` to get the profitable drying decision; the orientation pushes it toward the loss.
3. **The drying preview reports `costCents` without fuel in the headline**; `costCents: 6,000` is the dryer fee while the actual cash outlay is 76,119c because `fuelCostCents: 70,119` is a separate field. An agent that reads only `costCents` underestimates the drying decision by 12×.
4. **`grainGradeAfterDrying` is applied to the dried lot only via `dry_batch`/`aerate`, not automatically at elevator settlement.** A lot sold wet using `settle_elevator` keeps `"high moisture"` and pays both the grade haircut and the drying fee; only explicit pre-sale drying regrades it. This is correct if the elevator fee is meant to be the alternative, but the docs do not state that drying-at-settlement does not regrade.

## Fixes

- Resolve the crop's safe moisture band inside `grainGradeAfterDrying` (or pass `safe_storage_moisture_pct.max` for every grain/oilseed in `drying.ts:945` and both `storage.ts` calls). Add a regression test for corn at 13%, 14% and 15%.
- Change the observation/dryer recommendation to the target that maximizes net settlement, or publish both safe-min and safe-max route previews with total cash outlay (`dryingCostCents + fuelCostCents`).
- Rename `costCents` in the `storage.drying` row to `dryerFeeCents` and add `totalCostCents: costCents + fuelCostCents`.

## Evidence

- `source-verified`: `crop-quality.ts#grainGradeAfterDrying`, `drying.ts#estimateDrying`/`#dryGrainLot`, `storage.ts#dryBatch`, `observe-views-slices.ts#grainStorageView`.
- `runtime-probed`: seed-1 dry-to-13 and dry-to-15 runs; grade results and cash/NAV deltas recorded in [verification.md](verification.md).
