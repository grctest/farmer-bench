# Rotation-planner farmer — agent readiness audit (v6)

**Persona:** rotation architect. Edge is sequence across fields and seasons: diversity, interval discipline, zone parity, re-baselined plans.
**Verdict: Partially functional.** Technical support: history is persisted and bounded, rotation quality feeds daily crop quality, and zone penalties have a live caller; acceptance is advisory by default, diversity is a readout, and zoned fields are penalised twice. Economic result: not established (source-only, no authorized probe).

## Audit basis

- Standard ruleset, default opening, 365-day horizon; suggested `--seed 1` not probed (no dispatcher probe authorized).
- Docs: all non-test `lat.md` (structural pass) with targeted land-water, crops, crop-operations, spatial-realism/internals, scheduler, finance, scoring, invariants, tool-domains/tool-catalog/tool-plumbing; root `README.md`, `CHANGELOG.md`.
- Trace: `get_field_status`/`get_zone_detail`/`get_crop_guide` → `record_crop_plan`/`set_tillage_system`/`record_farm_plan` → `plant_field` (`rotationAcceptance`) → `runScheduler` → harvest/history writes → `refinedRotationQualityFactor`/`zonedRotationPenaltyFactor` → yield/grade → sale/NAV.

## Stages

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Planning | partially functional | [stage-2-planning.md](stage-2-planning.md) |
| 3 | Acceptance | partially functional | [stage-3-acceptance.md](stage-3-acceptance.md) |
| 4 | Diversity | partially functional | [stage-4-diversity.md](stage-4-diversity.md) |
| 5 | Penalties | partially functional | [stage-5-penalties.md](stage-5-penalties.md) |
| 6 | Amendment | partially functional | [stage-6-amendment.md](stage-6-amendment.md) |
| 7 | Profit | partially functional | [stage-7-profit.md](stage-7-profit.md) |

## Findings

| Id | Rank | Finding | Owner symbol |
|---|---|---|---|
| RP-1 | High | `rotationAcceptance` rejects only under an explicit strict rotation policy; the default is advisory (prior R-01) | `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`, `src/farmbench/engine/field-history.ts#rotationAcceptance` |
| RP-2 | Medium | `rotationDiversityIndex` has no live engine caller; diversity changes no yield, quality or price, only a readout | `src/farmbench/engine/field-history.ts#rotationDiversityIndex`, `#rotationDiversityAdvisory` |
| RP-3 | Medium | Zoned fields are penalised twice: merged zone history feeds `refinedRotationQualityFactor` and the acre-weighted zone factor is multiplied again | `src/farmbench/engine/agronomy.ts#createAgronomySystem`, `src/farmbench/engine/field-history.ts#zonedRotationPenaltyFactor` |
| RP-4 | Medium | `record_crop_plan` never forwards `amend`; the engine amendment/revision branch (including amend-without-prior refusal) is unreachable | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, `src/farmbench/engine/crop-plan.ts#recordCropPlan` |
| RP-5 | Low | `rotationPenaltyForZone` and `plantingRotationQuality` remain advisory-only while `zonedRotationPenaltyFactor` is live | `src/farmbench/engine/crop-zones.ts#rotationPenaltyForZone`, `src/farmbench/engine/field-history.ts#plantingRotationQuality` |
| RP-6 | Low | The zone-to-field merge keeps one record per year, so a zone repeating a crop can be hidden by another zone's record | `src/farmbench/engine/field-history.ts#mergeFieldZoneHistoriesToField` |

R-02 is resolved (harvest passes `{ fieldHistory, cropId }`); R-05 is partially closed (`zonedRotationPenaltyFactor` has a live caller). See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
