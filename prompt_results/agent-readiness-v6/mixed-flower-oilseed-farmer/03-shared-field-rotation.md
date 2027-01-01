# 03 — Shared field and rotation

## Scope

`record_crop_plan`, `rotationAcceptance`, `yearsSinceHistoryCrop`, and `withFieldHistory`; verify flower and sunflower blocks both write history, neither double-applies a rotation penalty, and a tight sunflower sequence is visible before planting.

## Context

Seed `--seed 1` (not run); ruleset `standard`; opening `F-001` 40 ac, zones `Z-01`/`Z-02`; horizon 365 days. Evidence class: `source-verified`; runtime not re-probed.

## Evidence matrix

| Check | Tool / action & schema | Registration & availability | Handler | Engine mutation | Scheduler / Night | Persisted state & invariants | Observation / alerts | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Crop plan | `record_crop_plan` (`fieldId`, `cropId`, per-bushel fields) | farm-plan registry; phase `*` | handler calls `recordCropPlan` | `state.extendedSystems.cropPlans.plans` | n/a | bounded `MAX_CROP_PLANS`, revisions | `get_farm_plan` read | none | `src/farmbench/engine/crop-plan.ts#recordCropPlan` | source-verified — **MXF-02** (flower crop rejected `NON_BUSHEL_LOT_CODE`) |
| Rotation acceptance | `plant_field` (`rotationPolicy: strict` opt-in) | `registry-work-order-planting` strict branch | calls `rotationAcceptance` | return verdict (no mutation) | n/a | reads `field.fieldHistory` | `rotation_interval_short:<crop>:<since>of<interval>y:inoculum_*` warning | none | `src/farmbench/engine/field-history.ts#rotationAcceptance` | source-verified |
| Years since crop | `plant_field` warning path + `get_field_status` | `collectPlantingWarnings` | calls `yearsSinceHistoryCrop` (via `yearsSinceCrop`) | no mutation | n/a | reads `field.fieldHistory` (bounded last 4) | `fieldHistory` array on `get_field_status`; `rotationPathogenPressure` | none | `src/farmbench/engine/field-history.ts#yearsSinceHistoryCrop`; `src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS` | source-verified |
| Field history write | harvest completion / planting | `withPlantingHistoryQuality` seeds a planting row; harvest writes yield | `withFieldHistory` / `withFieldHistoryOncePerCropYear` | replaces the same year's row; retains last 4 | Night rollover does not add rows | `assertHistoryAndGradedLots` bounds history; year-keyed | observation `fieldHistory` | none | `src/farmbench/engine/field-history.ts#withFieldHistory`, `#withFieldHistoryOncePerCropYear`; `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots` | source-verified |
| Zoned history merge | zoned harvest | `withFieldZoneHistories` | writes `zoneHistories` (keyed `fieldId:zoneId`) and rebuilds `fieldHistory` | zone series bounded to 4 | n/a | `mergePriorCropHistoriesToField`, `zoneHistoryKey` | observation `fieldHistory` | none | `src/farmbench/engine/field-history.ts#withFieldZoneHistories`, `#zonedRotationPenaltyFactor`, `#plantingRotationQuality` | source-verified |
| No double penalty | planting | `plantingRotationQuality` computed once and carried as `seedQuality` into work-order effect | `applyPlantCompletion` consumes `seedQuality` | only one rotation multiplier | scheduler | `cropStand` initial quality | `get_field_status` yield factors | none | `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` (seedQuality); `src/farmbench/engine/field-history.ts#plantingRotationQuality` | source-verified |
| Sunflower interval | `plant_field` / `get_field_status` | `ROTATION_INTERVAL_YEARS.sunflower = 2` | `collectPlantingWarnings` | none | n/a | `fieldHistory` shows prior sunflower years | warning `rotation_interval_short:sunflower:…:2y`; `rotationPathogenPressure` (Sclerotinia) | none | `src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS`; `src/farmbench/tools/registry/observability.ts#get_field_status` | source-verified |
| Flower rotation rules | `plant_field` | flower crop ids absent from `ROTATION_INTERVAL_YEARS` → default 0 | `rotationAcceptance` | interval penalty 0; consecutive-year penalty (0.04/yr, cap 0.15) still applies | n/a | zone history | `get_field_status` | none | `src/farmbench/engine/field-history.ts#rotationAcceptance` | source-verified |

## Findings

- **MXF-02 (Medium):** `record_crop_plan` rejects both flower crop ids (`NON_BUSHEL_LOT_CODE`) because the enterprise budget is per bushel; the flower block has no crop plan. `flowerEnterpriseBudget` supplies a separate bunch budget in observation.
- History and rotation are shared on the same field: both crops write `fieldHistory` rows keyed by crop/year, deduped by `withFieldHistoryOncePerCropYear`; a repeat-cut flower cycle's non-final cuts reset the stand but only the final cut writes field history (whole field), while zoned cuts update the zone series with the same year-key dedupe.
- Sunflower's 2-year interval is visible pre-plant via `collectPlantingWarnings` (`rotation_interval_short:…`) and `get_field_status.fieldHistory`; `rotationAcceptance` returns the numerical `penaltyFactor` (floor 0.7).

## Status

- **Partially functional**: shared history and rotation are wired for both crops, but the per-bushel crop-plan tool cannot record a flower plan (MXF-02).
- Evidence class: `source-verified` only. Runtime probe: not performed.
- **Remediation (2026-12-31):** implemented and verified — `record_crop_plan` accepts a bunch-denominated flower plan (`unit: 'bunch'`, `targetYieldBunchesPerAcre`, `expectedPriceCentsPerBunch`) and rejects per-bushel flower pricing. The pre-remediation findings above are retained as audit evidence. See `findings-and-fixes.md` Implementation status.

