# Stage 3 - Water quality and reserves

Design basis: `lat.md/nutrient-herd-detail.md#Reserves and mortality`, `lat.md/livestock-systems.md#Nutrition and growth`.

## What works (source-verified)

- `reserveQualityReport` (`src/farmbench/engine/livestock-reserves.ts` lines 295-377) now folds the persisted water quality score and trough/flow sizing into the drinkable share (`freezeShare * qualityShare * sizingShare`) and reports `frozenWaterFraction`, `usableWaterL`, `waterDaysRemaining` and alerts from the same shares that drive mortality. This closed the old "observation can disagree with the loss" gap for sizing.
- Thirst tiers (`thirstTierForShare`, `HUNGER_SEVERE_SHARE`/`THIRST_SEVERE_SHARE`) flow through `rollupCohortsHungerThirst` into cohort status (`livestock-cohorts.ts` line ~1985) and the herd detail paths.
- The tick consumes water availability through `herdSufficiency` (`livestock-tick-helpers.ts` lines 354-368): `waterSufficiency = (waterReserveL * waterAvailability) / head / need`. That value feeds `dailyMortality`'s water cause (0.035/day at zero), `conditionDrift` (-0.35/day at zero) and production sufficiency.
- Salt/nitrate quality is priced: `waterQualityFromTest` discounts nitrate > 200 ppm and salinity > 8 ppt.
- Reserves are deliberately capped at one current-day need (drought multiplier applied) by the fill gate (`registry-livestock.ts` lines ~2425-2448).

## Gaps for an agent

- The published herd `nutrition` projection is computed at a constant 10 C: `RESERVE_REPORT_INPUT.tMinC = DEFAULT_ALERT_T_MIN_C` (`observe-alerts.ts` lines ~2857-2861, used at ~4156-4163). `waterFreezeFraction(10, ...)` is 0, so `nutrition.frozenWaterFraction` is always 0 even on a hard-freeze night, and it is not labelled advisory.
- The same constant plus generic per-head needs (5 kg feed, 30 L water; `DEFAULT_ALERT_DAILY_FEED_KG_PER_HEAD`/`DEFAULT_ALERT_DAILY_WATER_L_PER_HEAD`, lines ~746-749) drive `reserveAlerts` (`observe-alerts.ts` line ~3009). For a layer flock whose full reserve is one day at ~0.3 L/head, "water under one day" is chronic false alarm; the frozen-water branch can never fire (finding SW-5).
- Reserve planning has no headroom: a fill may never exceed one current-day need, so an agent cannot build a multi-day buffer for a forecast freeze; it can only refill daily (documented, but it makes "reserve planning" shallow).
- The trough/flow sizing folded into the drinkable share is caller-supplied on a fill (`troughSpaces`, `flowLpm`) and persisted with no asset backing or cost, so an agent can self-attest adequate sizing (finding SW-21).
- `herdDetailNutritionStatus`/`nutritionShareAlerts` (`livestock-reserves.ts` lines ~876-926) have no callers; the per-head thirst roll-up reaches the agent only indirectly through cohort status.

## Verdict

**Functional for settlement, misleading for observation**: freeze-driven quality loss reaches thirst, condition and mortality, but the published nutrition projection is pinned at 10 C and generic needs.
