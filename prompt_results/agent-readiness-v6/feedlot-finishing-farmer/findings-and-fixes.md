# Findings and fixes - feedlot finishing farmer

Fixed setup: seed `42`, ruleset `realism_v1`, scenario "standard diversified farm", horizon 365 days. Runtime not re-probed; all findings are source-verified against current `src/farmbench`.

Counts: Critical 0, High 0, Medium 2, Low 2.

## FL-01 (Medium) - Finishing ration is phase-penalized until day 365

- Evidence class: source-verified.
- Where: `src/farmbench/engine/livestock-ration.ts#cattlePhaseForAgeDays` (lines 145-152), `#cattlePhaseGainFactor`, and the Night caller `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` (cattle phase block); purchase age from `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` (`feedlotPurchaseAgeDays`).
- Why: `buyLivestock` places a feeder at `daysSinceBirth = max(180, ageFromWeightDays(380)) = 180` on the 180-day feedlot curve. `cattlePhaseForAgeDays` is shared with cow-calf/dairy and returns `grower` for 91-365 days, `finisher` only after 365. A finishing enterprise that declares the correct `finisher` phase is therefore discounted 0.8x every Night for the whole 180-day finishing window (and a `starter` declaration 0.6x); the phase clock is calibrated to a 540-day cow-calf lifecycle, not a bought-in finishing contract. Declaring `grower` avoids the penalty but mislabels the ration.
- Fix: pass a feedlot-specific age basis to `cattlePhaseForAgeDays` in both `herdDiscipline` and the feed handler, e.g. days on feed (`daysSinceBirth - WEAN_MIN_AGE_DAYS['feedlot']`) or weight share of `SPECIES_GROWTH_CURVES['feedlot'].marketWeightKg`, keeping the same `starter/grower/finisher` boundaries.
- Positive regression: a feedlot placed at 380 kg and fed a complete `finisher` card gains at the full ceiling during days 180-360.
- Negative regression: a beef cow-calf herd at day 200 still expects `grower` and a `finisher` declaration still pays 0.8x.

## FL-02 (Medium) - Ration-switch penalty is suppressed by a caller declaration

- Evidence class: source-verified.
- Where: `src/farmbench/tools/livestock/registry-livestock.ts` feed handler (`transitionDays`, `abrupt`), `src/farmbench/engine/livestock-ration.ts#rationSwitchPenalty` and `RATION_TRANSITION_DAYS`.
- Why: `abrupt = rationChanged && transitionDays < 7`, and `lastRationChange*` is stamped only when `abrupt` is true. `transitionDays` is a caller argument with no persisted schedule, so a caller can switch the whole ration in one call while declaring `transitionDays: 7` and never pay the 0.6 health/day acidosis penalty. The penalty reads persisted dates, but the dates are written from a caller label.
- Fix: persist the requested transition on `feedLot` (start ordinal, from/to components) and let `rationSwitchPenalty` derive the daily ramping from elapsed ordinals; or cap `transitionDays` credit at the days actually elapsed since the previous fill.
- Positive regression: switching from a grower to a finisher card in one call without a persisted transition stamps the acidosis window regardless of the declared `transitionDays`.
- Negative regression: a ration kept unchanged for 7 days, or a transition actually spread over 7 daily fills, pays no penalty.

## FL-03 (Low) - Two feed-conversion readouts disagree with the tick

- Evidence class: source-verified.
- Where: `src/farmbench/engine/livestock-growth.ts#feedConversionAtWeight` versus `src/farmbench/engine/calibrated-livestock.ts#calibratedFeedConversionRatio`; exposed through `manage_livestock action=growth_curve|age_class` (`speciesStageReport`) versus `action=cohort|batch_status` (`cohortStatus`).
- Why: at placement weight 380 kg `feedConversionAtWeight('feedlot', 380)` is `6 * (0.8 + 0.585*0.4) = 6.2`, rising to 7.2 at 650 kg, while the Night growth ratio is the calibrated constant 6.0. Two agent-facing readouts give different FCR and `daysToMarket` forecasts for the same pen.
- Fix: have `speciesStageReport` report `calibratedFeedConversionRatio(speciesId) ?? feedConversionAtWeight(...)`, or label the weighted value advisory in the tool payload and `lat.md/livestock-systems.md#Nutrition and growth`.
- Positive regression: `growth_curve` and `batch_status` report the same FCR for the same feedlot pen.
- Negative regression: species without a calibrated baseline keep the curve value.

## FL-04 (Low, latent) - Feedlot still has a wean-age and weaned-premium entry

- Evidence class: source-verified.
- Where: `src/farmbench/engine/livestock-growth.ts#WEAN_MIN_AGE_DAYS` (`feedlot: 180`), `#weanedHeadPremiumCents` (250 kg wean weight x 20 cents = 5,000 cents/head for feedlot), `#weanEligibility` (explicit feedlot refusal), `#weanedSaleProductId` (`null` for feedlot); consumed by `src/farmbench/engine/livestock-value.ts#liveWeanedHead`.
- Why: no current tool path can set `weanedHead` on a feedlot herd, but if legacy/corrupt state carried it, the sale-gate readout, NAV and weaned premium would price a calf premium for finishing stock. The refusal lives in one function while the pricing helpers accept feedlot.
- Fix: remove the feedlot entry from `WEAN_MIN_AGE_DAYS` and return zero from `weanedHeadPremiumCents` when `weanedSaleProductId(speciesId) === null`.
- Positive regression: a feedlot herd with a forged `weanedHead` reports zero weaned premium and unchanged NAV.
- Negative regression: sheep weaning still pays the `lamb` premium.
