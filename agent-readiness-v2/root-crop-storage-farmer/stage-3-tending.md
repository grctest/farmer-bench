# Stage 3 — Tending (blight, spray, scouting, irrigation)

**Question:** can the agent see blight pressure, legally protect the canopy, and scout/irrigate a root crop through the public tool surface?

## Design intent

`lat.md/crop-operations.md#Interventions` grades spraying by coverage/drift/REI. `lat.md/crops.md#Crop quality and rotation memory` and `lat.md/compliance-trade.md#Application label checks` describe label-as-data enforcement. `lat.md/precision-agronomy.md#Scouting` says scouting reveals field truth.

## What works now (verified, seed 1)

- **Potato late blight is genuinely modeled.** `potatoBlightPressure` (`src/farmbench/engine/crop-quality.ts:27-67`) combines temperature, precipitation, canopy stage and prior-potato rotations; a nightly agronomy pass writes `field.cropQuality = {cropId:'potato', blightPressure}` (`src/farmbench/engine/agronomy.ts:697-723`). `potatoBlightQuality` and `potatoBlightTimingAdjustment` (`:71-74`, `:750-768`) feed the cure grade.
- `pestProfileForCrop` now selects `potato_late_blight` for a standing potato crop, and `scout_field` returns a seeded ±12% noisy weeds/insects/disease reading plus `epidemiology` treatment advice (`src/farmbench/tools/registry/field-work.ts:425-516`; profile at `src/farmbench/engine/pests.ts:168-182`). Wave C closed the free-ground-truth leak.
- `spray_field` is registered and reaches a real work order; generic REI, buffer, drift and resistance mechanics run on standard-path orders (`lat.md/crop-operations.md#Interventions`).
- `irrigate_field` creates real water work orders. (The crops-only v2 audit still reports a separate `water-rights.ts` date-check crash；not re-confirmed for this root-crop probe, where no irrigation was used.)

## What is still broken or missing

1. **The pressure that prices the lot is not the one scouting shows (RC5 / NEW-4).** `scout_field`'s `disease` comes from `pestPressureComponents` (`field-work.ts:394-463`), whereas the cure outcome reads `field.cropQuality.blightPressure` computed from nightly weather/wetness (`agronomy.ts:697-723`; `crop-quality.ts:330-339`). No tool publishes the latter. The agent can watch `disease` rise and still not know the blight term that will downgrade its cure grade.
2. **No crop-indexed label or blight product (RC6).** `CROP_PROTECTION_LABELS` still has exactly four keys — `herbicide-broadleaf`, `herbicide-grass`, `insecticide-generic`, `fungicide-generic` — with no crop index (`src/farmbench/engine/application-constraints.ts:467-525`). The catalog `crop_protection.json` lists the same four products. `createSprayWorkOrder` never checks the standing crop, so a fungicide on potatoes books `OK` without any "is this legal on potatoes at this stage?" question. `fungicide-generic` keeps a grain-shaped `stageCutoffStage:'grain_fill'` (`:519`), useless for a tuber canopy. Consequently `potatoBlightTimingAdjustment`'s "sprayedProtectant" trigger is not something the agent can deliberately and legally satisfy.
3. **No beet pest model (RC5, partly n-a).** `PEST_PROFILES` has `potato_late_blight` but no sugar-beet disease profile (`pests.ts:94-197`), so there is no beet-specific pressure to scout or treat; the "crop quality" edge remains potato-only.
4. **Rotation/plant-back still not a tending decision.** Prior-potato pressure is folded into nightly quality invisibly (`agronomy.ts:959-965` region); `diseaseIntervalInoculum` has no production callers.

## Exact fixes

- Add `blightPressure` and a plain-language risk band to `scout_field` sourced from `field.cropQuality.blightPressure` (`field-work.ts:498-520`), with the same ±12% observation noise used for other signals so hidden truth stays hidden.
- Add a `fungicide-blight` entry to `CROP_PROTECTION_LABELS` (`application-constraints.ts:467`) with `crops:['potato']`, stage windows `vegetative`/`flowering`, buffer/REI/PHI and a matching product in `catalog/data/products/crop_protection.json`; have `work-order-label-checks.ts#applySprayLabelChecks` evaluate it against the standing crop.
- Remove the grain `grain_fill` cutoff from the potato blight product.
- Optionally add a sugar-beet disease profile to `PEST_PROFILES` so beet scouting has a decision.

## Verdict

**Physics works; the decision does not.** Blight and scouting are real, but the exact signal that drives cure grade is hidden and no legal protectant product exists, so the persona's stated edge cannot be played deliberately.
