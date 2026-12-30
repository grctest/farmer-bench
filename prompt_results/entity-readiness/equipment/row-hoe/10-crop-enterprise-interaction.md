# 10. Interaction with the crop and enterprise served

## Scope anchor

Inter-row hoeing trades weed reduction against timing and skill-sensitive crop
injury. `applyFieldOperationCompletion` / `applyCropWorkOrderCompletion` must
reduce persisted weed pressure and book a crop-injury/stand penalty when skill or
timing is wrong; the crop stage gates the work; `buildObservation` reports weed
status, injury risk and the next enabling tool; a closed canopy, solid-seeded crop
or non-row field is consequential or refused; the outcome survives `runTick`.

## Evidence matrix

| Gate | Source symbol / file | Current source behavior | Class |
|---|---|---|---|
| Weed completion path | `engine/crop-operations.ts#applyFieldOperationCompletion` (`~1721-1870`) | For `operation === 'weed'`: resolves `tool` via `weedToolForOrder` (`hoe`/`weeder`), stage via `weedStageFromSeedbank`, decision via `weedToolDecision`, timing via `weedPassTimingOutcome` (crop stage, row spacing, operator skill), resistance stamp via `weedResistanceForOrder`. | source-verified |
| Weed reduction | `application-constraints.ts#mechanicalSeedbankAfter` (1091) | Success: `seedbank × (1 − 0.5 × efficacy)` clamped 0..1. Failure (too large/non-row): `seedbank × 1.05 + 0.02` (seed spread) and `sprayDamage + 0.15` (hoe non-row) / `+ 0.08`. | source-verified |
| Crop injury | `application-constraints.ts#weedPassTimingOutcome` (1065) | `lateCanopy` (flowering/grain_fill/mature) → efficacy ×0.75 and +0.06 injury; `lowSkill` (<0.5) → ×0.85 and +0.05; `tightRows` (<0.3 m) → +0.04; injury capped at 0.15 and accumulated into `field.sprayDamage` (cap 0.5). Notice `WEED_PASS_INJURY` names `train_worker` / `manage_work_windows`. | source-verified |
| Refusal codes | `application-constraints.ts#weedToolDecision` (931) | `HOE_NON_ROW_CROP` when hoe is used on a non-row crop; `WEED_TOO_LARGE_FOR_MECHANICAL` for large-stage weeds; a failed decision books seed spread + stand damage and a `WEED_TOOL_REJECTED` notice with `enablingTool: spray_field`. | source-verified |
| Crop stage gates | `registry-work-order-activation.ts` (lines 898-990) | Activation refuses closed canopy (`CANOPY_CLOSED`), tight row spacing (`ROW_SPACING_MISMATCH`), clean field (`WEED_PRESSURE_BELOW_THRESHOLD`), large weeds, and non-row crops; stage therefore gates entry as well as settlement. | source-verified |
| Row-crop gate | `application-constraints.ts#isRowCrop` (913), `ROW_CROP_IDS` | Corn/soybean/etc. are row crops; a hoe on a solid-seeded/non-row crop returns `HOE_NON_ROW_CROP` (a refusal with consequence). | source-verified |
| Observation | `observe-views.ts` lines 5564-5595 | `weedStage`, bounded `weedPressure`, `rowCrop`, `rowSpacingM`, `hoeInjuryRisk`, `weedControl.nextEnablingTool`/`activationTool`; `buildObservation` carries these into the field view before commit. | source-verified |
| Yield/stand coupling | `crop-completion.ts#applyCropWorkOrderCompletion`; agronomy `sprayDamage` → yield penalty | The accumulated `sprayDamage` is consumed at harvest/yield settlement; the pass outcome is persisted before `runTick` scoring. | source-verified |
| Resistance memory | `crop-operations.ts#weedResistanceForOrder` (`~184-245`) | Stamps a per-field `weedResistance { mode, factor, sameModeStreak, machineId }`, carried by an uncleaned machine; notice `WEED_RESISTANCE_STAMPED` with `manage_sprayer clean` enabling tool. | source-verified |

## End-to-end trace

`applyFieldOperationCompletion` (weed) → `weedToolForOrder` → `weedToolDecision`
→ `weedPassTimingOutcome` → `weedResistanceForOrder` → write
`field.weedSeedbank`, `field.sprayDamage`, `field.weedResistance` +
`WEED_PASS_INJURY`/`WEED_TOOL_REJECTED` notice → agronomy tick → harvest yield
settlement. `applyCropWorkOrderCompletion` folds an overdue planter's population
error into the persisted stand for comparison.

## Verdict

**Fully functional (source-verified)** for weed reduction, injury booking and
observation. Note: the completion path does not re-refuse a closed canopy,
non-row or large stage (it books consequence instead); the activation gate does
refuse those, so the combined loop is consequential.

## Related findings

- F-03: the hoe has no working-depth control, so "too deep" cannot be set or
  disclosed; only stage/canopy/skill/tight-row timing is modelled.
- WEED-01 (out of scope): `spray_field` tracks resistance only through the
  `sprayApplications` counter, not a persisted herbicide-resistance field.

