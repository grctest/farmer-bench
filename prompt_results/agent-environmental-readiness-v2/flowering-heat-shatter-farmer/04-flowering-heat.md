# Stage 4 - Flowering heat

## What works (source-verified)

- `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES` publishes per-group
  thresholds, graded loss, kill thresholds and the rule stage (corn 32 C,
  min 5 / max 10 pp/day, kill 38 C; soybean 32 C, 4 hot days, kill 38 C;
  small grain 32 C, kill 36 C; flower groups included).
- `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates` counts hot days
  only while the stand is in the rule stage (via `floweringHeatGroup`), applies
  graded loss through `#floweringHeatYieldFactor` and sets `heat` as the kill
  cause at the kill threshold. The agronomy tick carries the verdict into the
  stand (`floweringHotDays`, quality) and it survives to harvest
  (`crop-completion-harvest.ts` line 1543).
- `#floweringHeatYieldFactor(crop, stage, maxTempC, hotDays)` returns 1 outside
  the stage or below the threshold, and `max(0, 1 - lossPerDay/100 * hotDays)` after.

## Gaps for an agent

- **Unreachable thresholds on the audit seeds.** The prompt's High caveat says
  the defining grain heat thresholds are never exceeded during the flowering
  window on the audit seeds. Source reading is consistent: the thresholds are
  32-38 C while the generator's monthly normals top out at 30 C tMax
  (`src/farmbench/engine/weather.ts#MONTHLY_NORMALS`, July 18/30) with a
  +-1 C jitter plus a persistent offset - reaching 32+ requires an unusually
  warm draw. The rule is calibrated but rarely exercised.
- **The calibrated band is collapsed.** `floweringHeatYieldFactor` applies the
  midpoint `(min + max)/2` of the published per-day band, so corn always loses
  7.5 pp/day rather than 5-10 depending on how far above the threshold the day
  was (Medium).

## Fix

Scale the per-day loss by heat exceedance between `minimumLossPctPerDay` and
`maximumLossPctPerDay`, and add a band test (and a warm-seed scenario) that
actually crosses 32 C at flowering.

## Verdict

**Reachable in code, rarely reached in play.**
