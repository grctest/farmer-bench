# Stage 6 — Development pacing

Do GDD-driven stage transitions change quality/pest/harvest timing, or are they cosmetic labels? **For the thermal pipeline, they are consequential.** Stage gates pollination, pest/lodging factors, kill gates and the harvest maturity requirement, and GDD history drives maturity date, moisture and quality. The limit is that *light*-driven pacing reaches only winter wheat (and solar not at all), so most of the persona's edge still cannot change these outcomes. [[lat.md/crops#Yield and harvest]] [[lat.md/crop-operations#Harvest losses and field history]]

## What works

- `stageForGdd` drives `cropStand.stage` on every tick (`src/farmbench/engine/phenology.ts:294`); that stage is read across the season: pollination only at `flowering` (`agronomy.ts:731-744`), pest/lodging/stage-weighted stress (`agronomy.ts:928-971`), frost/drown/hail/drought/heat kill gates (`agronomy.ts:1029-1107`), and `harvest` refuses a stand that is not `mature` (`src/farmbench/engine/crop-completion.ts:777-781`). Stages are therefore load-bearing, not decorative.
- `findMaturityOrdinal` (`crop-completion.ts:414-425`) walks `stand.qualityHistory` `growthGdd` until `gddTarget*0.95`, giving a GDD-derived maturity day. That day feeds `estimateHarvestMoisture` (`:353-411`), moisture-coupled shatter/harvest loss (`:802-818`) and disease-timing factors (`:943-1000`) — so GDD pacing changes harvest timing and grade/loss, not just a label.
- Quality integrates GDD: `advanceCropStandTick` computes `dailyQuality` from the six stress categories and `cumulativeQuality` via `seasonQualityIndex` (`phenology.ts:301-337,539-573`); `biologicalYieldPerAcre` accrues from `growthGdd × growthSufficiency` (`:319-334`). Harvest settles `biologicalYield(stand.yieldPotentialPerAcre, stand.cumulativeQuality)` (`crop-completion.ts:786-789`), and sale paths pay settled lot value (`src/farmbench/engine/market-sale-paths.ts#qualityAdjustedPriceCents`, [[lat.md/enterprise-economics#Chains and sale paths]]). Real yield/quality differences *would* reach cash.
- Thermal stress is stage-aware: `waterStressStageFor` and heat/frost factors are applied through `etWaterQualityFactor` and `thermalQuality` (`agronomy.ts:97-124,891-898,1124-1151`). [[lat.md/crops#Yield and harvest]]

## What is broken or missing for an AI agent

- **F-01/F-02/F-03 — the light-specific pacing is cosmetic for nearly every crop.** Because solar radiation is unconsumed and vernalization/photoperiod are hardwired to winter wheat (F-01/F-02) with delay-only, short-day behaviour (F-03), an agent that synchronises flowering with favourable light sees no yield difference on corn, soybean or any other crop. The *thermal* pacing works; the *light* pacing does not.
- **F-07 — the agent tracks the wrong GDD number.** Observed `field.gddAccrued` diverges from stand GDD (see stage 1/3), so the agent cannot reliably time a stage from what it can see. [[lat.md/tools#Observations]]
- **F-10 — even when quality changes reach cash, the year is unprofitable** (stage 7), and there is no counterfactual test showing a light-aware plan beats a naive one.
- [[lat.md/crops#Yield and harvest]] notes yield factors are intentionally partial/uncalibrated; [[lat.md/validity-evidence#Baselines]] states realized yields and fixed household/rent costs still need external calibration.

## How to fix

1. Land F-01–F-03 so solar/day length actually change `growthGdd`, `dailyQuality` or stage timing for a configurable set of crops; then add a seeded counterfactual asserting different flowering day/quality between a light-aware and naive planting of the same crop.
2. Make `FieldObservation` report stand GDD/target/fraction and stage-transition reasons so an agent can verify pacing from the public surface.
3. Add an audit-trace field (e.g. a bounded `developmentLedger` on the stand) recording GDD source, photoperiod multiplier and vernalization fraction at each stage change, to make "light paced this transition" auditable.

## Evidence

Source-verified: `phenology.ts:294,301-337,539-573`; `agronomy.ts:97-124,731-744,891-898,928-971,1029-1107,1124-1151`; `crop-completion.ts:353-411,414-425,777-781,786-789,802-818,943-1000`; `market-sale-paths.ts#qualityAdjustedPriceCents`. Runtime probe unavailable (environment EIO), see folder README.
