# Gate 4 - Propagating

Verdict: **Partially functional.** Sclerotinia propagates to dry bean and back
through the shared host group, shared bins spread moisture damage, and hives are
a shared resource. An unharvested sunflower stand does not propagate a carryover
penalty because it is absent from the unharvested marker table.

Audit identity: seed 1, standard ruleset, 365-day horizon (730 for rotation
claims), full observability, herd livestock detail, baseline perturbation,
standard difficulty, pragmatist stance. No runtime probe was run.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `plant_field` (successor), `store_grain` (shared bin), `manage_bees` (hives), `spray_field` |
| Registration and availability predicate | standard crop tools |
| Handler | `crop-completion.ts#applyPlantCompletion`; `storage.ts#store_grain`; `market-system.ts` Night |
| Engine mutation | successor `plantingFitness` (unharvested carryover and rotation quality), lot moisture/grade in shared bin, colony health and placement |
| Scheduler/Night caller | `agronomy.ts#createAgronomySystem` (pest pressure), `market-system.ts` Night |
| Persisted state | `field.fieldHistory`, `field.weedSeedbank`, lot `storageQuality`, apiary colony state |
| Observation/alert | rotation/weed alerts from `application-constraints.ts#weedStageFromSeedbank`; field status rotation hints; silo-heating notices |
| Recovery action | longer rotation, fungicide, bin preparation, aeration |
| Buyer/disposal gate | grade gates at every outlet |
| Ledger/NAV settlement | successor yield and grade, storage loss postings |
| Source symbols | `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` (sunflower `sclerotinia`, dry_bean `sclerotinia`), `#rotationPathogenPressure`, `#refinedRotationQualityFactor`, `#ROTATION_INTERVAL_YEARS` (sunflower 2, dry_bean 3); `pests.ts#PEST_PROFILES.dry_bean_sclerotinia` (`cropIds: ['dry_bean','sunflower']`); `field-history.ts#UNHARVESTED_HISTORY_MARKERS` (pumpkin, dry_bean only); `drying.ts#binMixingSpoilageShare`; `bees.ts#effectiveHives` |
| Evidence class | source-verified |

## Propagation paths

1. **Sunflower -> dry bean (and back).** `ROTATION_PATHOGEN_HOST_GROUPS` maps both
   to `sclerotinia`; `rotationPathogenPressure` counts host-group seasons in the
   last `interval x 2` records and adds 0.12 per consecutive host season.
   `refinedRotationQualityFactor` multiplies by `1 - 0.08 x pressure` into the
   management-quality channel, and `pestPressureComponents` shares the
   `dry_bean_sclerotinia` profile across both crops. Source-verified.
2. **Shared bin.** `binMixingSpoilageShare(spreadPct)` returns 0 up to 2% spread,
   then up to 25%; a wet sunflower lot heats its mates (co-storage stamps), and
   isolating the wet lot costs `CO_STORAGE_ISOLATION_COST_CENTS`. Source-verified.
3. **Shared hives.** `effectiveHives` pools colonies across fields and
   pollination contracts reserve colonies; a field with no hives takes the
   0.925 floor while a fully covered field reaches 1.075. Source-verified.
4. **Shared machine/header.** Trailer-bed carryover and header mismatch are
   generic grain paths; sunflower is a `row_crop` with a corn-header scope
   comparison (`harvest.ts#headerMismatchOutcome`, 18% loss + 5% dockage when
   mismatched and acknowledged).

## Gap

Two defects stack. First, the planting path never writes a yield-less field-history
row: `field-history.ts#withPlantingHistoryQuality` has no caller, and history rows are
written only at harvest (`crop-completion.ts#applyPlantCompletion` does not call
`withFieldHistory`, while harvest does through `withFieldHistoryOncePerCropYear`).
So no crop's unharvested marker can be produced, including pumpkin and dry bean.
Second, `UNHARVESTED_HISTORY_MARKERS` lists only `pumpkin` and `dry_bean`, so even
with the row fixed, sunflower would still be invisible to
`unharvestedCarryoverFitnessFactor`. A successor sunflower or dry bean therefore
gets no carryover haircut (0.06/marker, floor 0.82) even though the shared
Sclerotinia host group is exactly the case the marker mechanism documents.
Filed as F6.
