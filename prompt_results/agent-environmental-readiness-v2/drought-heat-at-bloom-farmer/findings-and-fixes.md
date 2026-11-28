# Findings and fixes — drought-heat-at-bloom farmer (re-run vs current source)

Severity order High → Medium → Low. Every claim re-verified against current source; evidence labels: [S] source-verified, [R] runtime-probed (Node v26 type-stripping, seed 1 / year 1), [C] committed-artifact.

## F34-01 — High — Anthesis heat-kill gate unreachable on the audit seed
**[R]** `agronomy.ts:1404-1415` requires `floweringHotDays >= HEAT_DOME_REQUIRED_HOT_DAYS` (5, `events.ts:170`) plus `tMax > heatDomeTriggerC`; `hotDayStreak` (`events.ts:175-193`) also needs 5 consecutive ≥35 °C days for the rolled event. Probe seed 1 year 1: max streak = 2 for neutral, drought and heat regimes (corrected from stale "3 heat"). Yield-level loss IS live: corn `VT_R1` 37 °C ×3 → 0.775 via `floweringHeatYieldFactor` (`timing-curves.ts:656`, `agronomy.ts:1319`).
**Fix:** lower `HEAT_DOME_REQUIRED_HOT_DAYS` to a reachable streak or arm the agronomy kill from `heatDomeArmedForYear` (`events.ts:196`) instead of an independent 5-day streak.

## F34-02 — High — No profitable fixed-seed drought/heat hedge season
**[C]** `docs/reference/scripted-year-baseline.json` seeds 1–3 all `profitable:false`. **[S]** `lifecycle-drivers-environmental.ts#ENVIRONMENTAL_LENSES:13-19` exposes only `structure_condition`, `soil_fertility`, `compaction_stone`, `standing`, `honey_grade` — no drought/heat apiary lens (the stale `mechanicScenarios` citation no longer exists in `src/`).
**Fix:** publish paired drought/neutral and heat/neutral counterfactuals with NAV/profit deltas driven through `ENVIRONMENTAL_LENSES`.

## F34-03 — Medium — Climate fallback disagrees with catalog regime order
**[S]** `weather.ts:856-860` fallback thresholds (drought <0.12 first) vs `regimes.json:5-18` (neutral 0.50 first). **[R]** seed-1 year-1 draw 0.0715 → `drought` via fallback, `neutral` with the shipped catalog.
**Fix:** derive fallback cumulative probabilities from `regimes.json` order, or fail closed without a catalog.

## F34-04 — Medium — Drought desiccation floors at 0.44, not near zero
**[S]** `apiary-quality.ts#droughtDesiccationFactor:102-105` = `max(0.3, 1-0.7*severity)`. **[R]** 0.8→0.44, 0.6→0.58, 1.0→0.30.
**Fix:** lower the floor / raise regime severity and assert the intended minimum in a test.

## F34-05 — Medium — Advisory forage omits drought severity
**[S]** settlement passes `droughtSeverity` (`bees.ts:1516`), the advisory `manage_bees action:forage` path (`registry-livestock-bees-actions.ts:1513`) does not; a `droughtSeverityForState` helper already exists for other tool paths.
**Fix:** one shared `forageIndexForState` helper for advisory, tick and settlement.

## F34-06 — Medium — `get_apiary_quality` omits drought/heat hive signals
**[S]** `foundation.ts#apiaryQuality:609-663` has no drought severity, smoke taint, siting hazard or varroa season; those exist in `ApiaryObservation` (`observe.ts:948+`).
**Fix:** add the four fields to the quality row.

## F34-07 — Low — Stale honey-grade read in food-safety observation
**[S]** `observe.ts:543-557` reads `view.moisturePct`/`view.floralPurityPct`; `ApiaryState` stores `honeyMoisturePct`/`honeyFloralPurityPct` (`bees.ts:197-198`). Reported grade falls back to 18 %/90 %.
**Fix:** read the persisted `honey*` field names.

## F34-08 — Low — Dead legacy heat curve and stale duplicate file
**[S]** `timing-curves.ts#floweringHeatFactor:269` has no production callers (live is `floweringHeatYieldFactor:656`); `agronomy.ts.new` is a stale copy still present in `src/farmbench/engine/`.
**Fix:** remove both.

## Previously reported, now resolved / no longer reproducing (verified this run)
- Regime application: `applyClimateRegime`/`applyClimateRegimeState` mutate weather and humidity — **[S]** still live.
- Drought → honey/contract path: `droughtSeverity` reaches `forageIndex` at tick and settlement — **[S]** still live (advisory path gap remains F34-05).
- Calibrated heat yield curve and `CALIBRATED_EXTREMES#heat_dome` wiring — **[S]/[R]** still live.
- Bloom-overlap settlement and registered heat/mite/smoke alerts — **[S]** still live.
- No prior finding was removed outright; F34-01's numeric evidence was corrected (streak 3 → 2).
