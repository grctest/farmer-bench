# Stage 9 — Termination execution and "grading"

**Verdict: Partially functional** (source-verified). No runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence class |
| --- | --- | --- |
| No combine/test weight/grade required for cover_mix | `grain-handling.json` `cover_crop` row all null; `harvestExplainView` returns `undefined` for cover_mix (`observe-views.ts` ~4282) | source-verified |
| Whole-field termination deposits biomass/residue and N credit | `crop-operations.ts#applyCoverTermination` (`residueKgHa += biomassKgHa * 0.6`, soil N) | source-verified |
| Zoned termination clears stand and records history | `crop-zone-commit.ts#applyZoneDECommit` `case 'terminate_cover'` → `crop-zones.ts#terminateZoneCover` | source-verified |
| Whole-field `harvest_field` refuses cover_mix | `registry-work-order-harvest.ts` → `UNPRICED_CROP` (base_price null) | source-verified |
| Zoned `harvest_field` lacks that guard | `createZonedHarvestWorkOrder` never checks `base_price`; `crop-zones.ts#harvestZone` throws `UNSELLABLE_CROP` at commit | source-verified |
| `harvestToInventory` refuses cover_crop lots | `harvest.ts#harvestToInventory` throws `ToolInputError('UNSELLABLE_CROP...')` when `handlingClass === 'cover_crop'` or `basePriceCentsPerUnit === null` | source-verified |
| Rejected/blocked termination does not silently grant the credit | `applyCoverTermination` only runs on completion of a `terminate_cover` order; a rejected `createTerminateWorkOrder` returns before order creation | source-verified |
| Post-termination rollback | work-order completion exceptions are caught in scheduler (`applyCropWorkOrderCompletion` catch) for whole-field; zoned `applyZoneDECommit` rethrows | source-verified |

## Trace

- **Executed by**: `applyFieldOperationCompletion` (whole-field) / `applyZoneDECommit` (zoned) on `terminate_cover` work-order completion.
- **"Grading"**: the measured outputs are the N credit (`nitrogenCreditPotentialLbAc`), weed-pressure reduction (seedbank × 0.85), residue return, and the service credit; there is no grade/moisture/test-weight path.
- **Ledger/NAV:** whole-field service credit to `cash`/`other_income`; zoned no posting (F1).
- **Invariants:** `applyNutrients` maintains the N pool identity; no cover-specific invariant.

## Gaps

- Zoned termination skips the service credit (F1).
- A mature zoned cover_mix can book a harvest order whose commit throws `UNSELLABLE_CROP` — uncaught in the zoned commit path (F8).
- A zero-biomass termination still posts the full service credit (F2).

**Verdict: Partially functional.** Whole-field termination is correct; zoned termination and zoned harvest have real defects.
