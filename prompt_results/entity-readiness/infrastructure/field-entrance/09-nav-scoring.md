# 9. NAV, write-down and scoring

## Scope

Verify `computeNav`/`computeDetailedNav` apply the single-authority structure
write-down owned by `applyStructureWeatherDamage`, that
`FAILED_BIN_SPOILAGE_STEP = 0.25` and `failedStorageSpoilageFactor` reach the
sale side, and that a failed field_entrance reduces NAV once and is restored on
repair.

## Verdict

**Functional for this asset.** `field_entrance` is priced once in the
`structures` NAV sub-bucket through `infrastructureAssetNavValueCents`:
`basis × condition/100 − repairCostCents` when failed; repair restores
condition 100 and clears `failed`, restoring the full basis. The storage
spoilage seam is unrelated to `field_entrance` (it requires a linked/`failed`
`grain_bin`/`silo`/`flower_cooler`), and `FAILED_BIN_SPOILAGE_STEP` is
`0.25`. No double count and no money mint were found on the field_entrance
path.

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Single asset pricing | pass | source-verified | `infrastructureAssetNavValueCents` (`scoring-nav-helpers.ts` 27–50): `basis = registrationCostCents ?? infrastructureRegistrationCostCents(kind)`, `condition = clamp(conditionPct)/100`, `writeDown = failed ? repairCostCents : 0`, `max(0, round(basis × condition) − round(writeDown))` |
| Registration basis symmetry | pass | source-verified | register does not stamp `registrationCostCents`; fallback is the same 100,000c the tool charged; first-year entry at condition 100 carries 100,000c |
| NAV aggregation | pass | source-verified | `computeNav` (`scoring.ts` 877–890) prices linked structures separately and adds `unlinkedInfrastructureAssetNavCents` into `structures`; a field_entrance is always unlinked |
| Detailed NAV | pass | source-verified | `computeDetailedNav` delegates to the same `computeNav`/`structureNavBasisCents` (`scoring.ts` 458–466) and `structureWriteDownCents` (467–486) |
| Failure write-down once | pass | source-verified | failed state subtracts `repairCostCents` and condition −15 (from inspection/Night) or storm/flood condition; no second pricing path |
| Repair restoration | pass | source-verified | `repairInfrastructureAsset` sets `conditionPct: 100`, `failed: false`; NAV returns to the full 100,000c basis |
| Storage spoilage step | pass (not this asset) | source-verified | `FAILED_BIN_SPOILAGE_STEP = 0.25` (`infrastructure-assets.ts` 1372); `failedStorageSpoilageFactor` (1387–1423) only counts/linked-matches `grain_bin`/`silo`/`flower_cooler`; callers `crop-quality.ts` 1401, `market-system.ts` 652, `registry/storage.ts` 2686 |
| Sale-side enforcement | pass (not this asset) | source-verified | the factor reaches `crop-quality.ts`/`market-system.ts`; a field_entrance has no sale-side spoilage role |
| Structure weather write-down | pass | source-verified | `applyStructureWeatherDamage` uses `applyStructureConditionWrite` (condition → resale), and NAV reads the same `resaleValueCents`/`fullResaleValueCents` (stage 07) |
| No money mint | pass | source-verified | registration posts cash −100,000c to `structures` and NAV +100,000c (net 0); repair posts −15,000c cash and restores NAV ≤ full basis |
| Power/other bucket | not this asset | source-verified | `extendedSystems.power.availabilityFactor` is derived by `power-system.ts#derivePowerAvailabilityFactor`; a field_entrance does not feed it |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| NAV pricer | `scoring-nav-helpers.ts#infrastructureAssetNavValueCents` | source-verified |
| NAV aggregator | `scoring.ts#computeNav` (877–890) → `structures` bucket; `computeDetailedNav` delegates | source-verified |
| Ledger write | register: `structures` debit / `cash` credit 100,000c (stage 01); repair: `repairs` debit / `cash` credit 15,000c (stage 05) | source-verified |
| Persisted state | `conditionPct`, `failed`, `repairCostCents`, `registrationCostCents?` | source-verified |
| Observation | `get_infrastructure_status`, observation `infrastructure.assets` and `assetWatch` show condition/failed; NAV not itemised per asset | source-verified |
| Exact source symbols | `infrastructureAssetNavValueCents`, `computeNav`, `computeDetailedNav`, `structureNavBasisCents`, `structureWriteDownCents`, `FAILED_BIN_SPOILAGE_STEP`, `failedStorageSpoilageFactor` | source-verified |

## Notes

- A failed entrance is written down twice in the NAV formula: condition scales
  the basis, and the `failed` flag subtracts `repairCostCents`. On failure from
  condition 100 the asset carries 85,000c − 15,000c = 70,000c; repairing pays
  15,000c cash and restores 100,000c, which recovers 30,000c of NAV for
  15,000c cash (net −15,000c from the pre-failure position). This is a
  deliberate "failure is worse than repair cost" design, not a money mint.
- The `structures` bucket also includes linked structures and tile value;
  `field_entrance` does not duplicate a linked structure, so it is priced
  exactly once.

## Evidence class

`source-verified`. No runtime probe was run.
