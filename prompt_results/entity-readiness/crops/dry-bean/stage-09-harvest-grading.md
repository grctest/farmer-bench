# Stage 9 — Harvest execution and quality grading

## Scope

Verify a matched grain header, calibrated combine settings, combine loss/dockage, integer
pound quantities, 60 lb/bu test weight, the 22 % severe gate, grade/dockage on the lot,
nutrient export, and rollback on rejection.

## Evidence matrix

| Claim | Evidence | Source anchor |
|---|---|---|
| Combine configuration check | source-verified | `src/farmbench/engine/machinery.ts#checkMachineConfigure` |
| Setting windows | source-verified | `machinery.ts#COMBINE_SETTING_WINDOWS` |
| Header/crop compatibility | source-verified | `machinery.ts#headerCoversCrop` (used in activation + configure) |
| Rotor loss / cracked dockage | source-verified | `machinery.ts#combineRotorLossPct`, `#crackedGrainDockPct`; `machinery-system.ts#applyCombineLoss` |
| Combine loss at completion | source-verified | `harvest.ts#combineLossFromSettings`; `crop-completion-harvest.ts:1113` |
| Header mismatch and rock ingestion | source-verified | `harvest.ts#headerMismatchOutcome`, `#rockIngestionOutcome` |
| Integer pound lot quantities, unit `lb` | source-verified | `harvest.ts#harvestToInventory` (integer quantity); yield unit from `dry_bean.json` `lb/ac` |
| 60 lb/bu test weight | source-verified | `grain-handling.json`; `crop-quality.ts#grainTestWeightBand` |
| 22 % severe gate | source-verified | `crop-quality.ts#DRY_BEAN_SEVERE_MOISTURE_PCT`, `#cropQualityRefusal` (called by `settledLotPriceCents` and `effectiveGradeForLot`) |
| Split / foreign-material thresholds | source-verified (code) — **no producer** | `crop-quality.ts#DRY_BEAN_REFUSAL_SPLITS_PCT`, `#DRY_BEAN_REFUSAL_FM_PCT`, `#dryBeanDockCentsPerLb` |
| Pod shatter at harvest | source-verified | `crop-quality.ts#dryBeanPodShatterLb`; `crop-completion-harvest.ts:1328` |
| Sclerotinia grade overlay | source-verified | `crop-quality.ts#sclerotiniaTimingGrade`; `crop-completion-harvest.ts:348` |
| Nutrient export | source-verified | `crop-nutrients.ts#settleCropNutrientsAtHarvest`; `crop-completion-harvest.ts:908` |
| Rejected work rolls back, no lot minted | source-verified | `harvest.ts#harvestToInventory` throws on invalid; `withPersistedRefusalReason`; ledger keyed by order id |
| BIN_FULL capacity gate | **source-verified gap** | `crop-completion-harvest.ts` — `expectedLotBushels` is null when `oilseedLbPerBushel` is undefined (see F-02) |

## Trace

- **Exposed / Reachable** — `harvest_field`, `create_harvest_work_order`,
  `manage_machinery` (configure).
- **Executed** — `applyHarvestCompletion` computes biological yield × cumulative quality,
  harvest moisture, test weight, grade, combine loss, shatter, sclerotinia overlay and
  nutrient export; `harvestToInventory` mints the lot.
- **Effective** — combine settings and header choice change loss and dockage; grade,
  moisture and test weight persist on the lot and feed settlement.
- **Observable** — harvest explain block exposes yield limiters and quality split.
- **Settled and durable** — harvest summary persisted per field/crop/year; nutrients
  reconciled to the soil pool.
- **Gap** — splits and foreign material are never stamped on a dry-bean lot by harvest,
  so those docks/refusals cannot fire (F-03).

## Verdict

**Partially functional** (source-verified). Core harvest and grading are wired; split/FM
grading has no producer. No runtime probe.

## Post-implementation addendum (2027-01-01)

F-02 and F-03 are fixed. The `BIN_FULL` gate now derives the dry-bean pound→bushel weight
from the catalog (60 lb/bu) in `crop-completion-harvest.ts#harvestBinCapacityBlock`, and
harvest now stamps `splitsPct` / `foreignMaterialPct` derived from the combine settings,
header mismatch and rock ingestion. Verdict: **Fully functional**. Evidence: `DB-15` and
`DB-16` in `tests/unit/entity-readiness/crops-dry-bean.test.ts`.
