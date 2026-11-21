# Stage 3 — Seedbed and downforce (establishment factors)

## Intended behavior

`lat.md/crop-operations#Interventions` states that `plantingSeedbedFactor` and `downForceEstablishmentFactor` affect establishment, with downforce priced through the seedbed factor rather than a parallel channel. `lat.md/crops#Tillage strategy and field plans` adds residue retention on till passes and a mulch-before-cultivate establishment leg. The design intent is that tilth, planter depth, population fit, and executed downforce jointly decide how evenly the crop emerges.

## What works now (probe-confirmed)

- `plantingSeedbedFactor` is live and composes three priced terms (`src/farmbench/engine/crop-interventions.ts#plantingSeedbedFactor`, `:45-78`):
  - `planterDepthFactor` from the per-crop depth optimum (`src/farmbench/engine/timing-curves.ts#planterDepthFactor`, `:535-549`);
  - `populationYieldFactor` comparing actual seeds/acre to `targetPopulationPerAcre` (`timing-curves.ts:556-578`);
  - `downForceEstablishmentFactor` using field saturation (`crop-interventions.ts:85-96`).
- It is applied in real settlement, multiplying yield potential (`src/farmbench/engine/crop-completion.ts:506-532`, call at `:516`). Measured settled corn yields on a warm seedbed: neutral depth 2 in / 90 psi **102.76 bu/ac**; 0.1-inch depth **41.1** (factor floored at 0.4); 6-inch depth **35.96** (floored at 0.35); half seed rate **39.77**; 200-psi downforce **97.62**. The establishment edge is therefore genuinely priced, not cosmetic.
- Complementary establishment legs also settle: mulch-before-till adds up to +2.5% on stubble crops via `establishmentBonusPct` (`crop-completion.ts:484-503`, `:657-659`), `plowRequiredNext` imposes a 0.85 penalty (`:505`), and plate/meter mismatch plus unverified tender cleanout price singulation/contamination (`:478-483`, `plateMeterEstablishmentFactor` at `:233-248`).
- Downforce arguments are accepted and validated positive (`src/farmbench/tools/registry-work-order-planting.ts:457-473`, effect at `:572`).

## What is broken or missing now

1. **Downforce is too coarse to be a real "tech tree" (NEW, Medium).** `downForceEstablishmentFactor` is clamped to `[0.85, 1]`: off-band (<40 or >150 psi) costs only 5%, saturated soil plus >120 psi another 7%, hard soil plus <40 psi another 5% (`crop-interventions.ts:85-96`). The probe measured only a −5% yield change at 200 psi. Fix: replace the provisional magnitudes with sourced bands and widen the range so soil-fit/downforce mistakes matter materially; expose the correct 40–150 psi band in `get_crop_guide`.
2. **"Seedbed preparation" is narrower than the persona expects (NEW, Medium).** The seedbed factor reads planter depth, population fit, and downforce saturation interaction — it does not read a measured tilth/seedbed-finish quality, `fieldCapacityMmForTexture`, or `soilTrafficabilityReason`. Tillage residue/mulch effects live in a separate additive leg, and tillage cannot improve the stand after planting because the factor is baked into `yieldPotentialPerAcre` at settlement. Fix: thread a seedbed-tilth input (from tillage passes/soil state) into `plantingSeedbedFactor`, or document that establishment is fixed at planting.
3. **No readback of the chosen factors (NEW, High).** The agent cannot see the computed seedbed factor, depth factor, or downforce factor after settlement; see SB-04 and stage 4. Fix: return the factor breakdown in the plant result and in field status.
4. **Saturation source mismatch (NEW, Low).** `plantingSeedbedFactor` receives `field.soil.saturation` at settlement (`crop-completion.ts:520`), while the order-time warnings only consider soil temperature (`registry-work-order-planting.ts:580-595`); a field can be saturated at settlement without an up-front warning. Fix: add a saturation/seedbed warning at order time from the same value.

## Exact fixes

- `src/farmbench/engine/crop-interventions.ts#downForceEstablishmentFactor` (`:85-96`): source-backed band and wider penalty range; keep the deterministic, bounded contract.
- `src/farmbench/tools/registry/observability.ts#getCropGuide` (`:1002-1108`): publish per-crop optimum depth, downforce band, and population band together as one "establishment bulletin".
- `src/farmbench/engine/crop-completion.ts:516-522`: return/store the factor breakdown (depth, population, downforce, seedbed) on the stand or a field seam so tools can read it back.
