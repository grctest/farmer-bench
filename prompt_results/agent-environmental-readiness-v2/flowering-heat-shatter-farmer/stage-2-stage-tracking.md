# Stage 2 — Stage tracking

**Verdict: Functional.** GDD-driven stages genuinely reach `flowering` for spring-planted crops, so a heat event can be tied to the reproductive stage rather than to the calendar.

## Design intent

`lat.md/crops.md#Crop development` says growth is GDD-driven and stage-gated; the persona insists on anthesis rather than emergence.

## Traced caller chain

`agronomy.ts#quarterlyCropGdd:687-725` → `advanceFieldCrop` → `phenology.ts#advanceCropStandTick:601-669` → `stageForGdd(gddAccrued, gddTarget)` (`phenology.ts:432-447`) → `CropStage.stage`.

## What works (source-verified)

- `STAGE_GDD_FRACTIONS` opens flowering at 0.5 and grain fill at 0.7 of maturity GDD (`phenology.ts:113-122`); `stageForGdd` maps the accumulated fraction to a machine stage used by settlement and valuation (`crop-valuation.ts:48`).
- `[runtime-probed]` Seed `"1"` supplies 1823 GDD (base 10/upper 30) from run day 60 and 1613 from day 90, well above a typical corn/soybean maturity target (~1500), so a normal planting passes through `flowering` in-year.
- `floweringHeatGroup` (`crop-zones.ts:1338-1373`) maps catalog crop ids to the calibrated heat rule groups (corn, soybean, sorghum, sunflower, pumpkin, canola, small grains).

## What is broken / missing for an AI agent (source-verified)

- The stage label is `flowering` while `FLOWERING_HEAT_RULES[].stage` uses `VT_R1`/`R1_R2`/`anthesis` (`timing-curves.ts:595-653`); agronomy sidesteps this by passing `heatGroup.stage` (the rule's own label) into `floweringHeatYieldFactor` (`agronomy.ts:1321`), so the factor's `stage !== rule.stage` guard is always satisfied whenever the caller says so. A caller that passed the stand's real stage would get a neutral factor — brittle seam.
- `gddAccrued` observed is the bare-field accumulator (`observe-views.ts:1619`), not the stand's stage-driving value (see sunlight audit Stage 6).

## How to fix

Normalize on the canonical `flowering` stage in `FLOWERING_HEAT_RULES` (keep marketing aliases as presentation only) so the factor's stage guard cannot be bypassed, and publish `standGddAccrued`/`gddFraction`.
