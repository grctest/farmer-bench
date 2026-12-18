# Stage 4 - Flowering heat

## What works (source-verified)

- `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES` (lines 585-675)
  publishes per-group graded thresholds, loss bands, hot-day minimums, kill
  thresholds and rule stages: corn 32 C / 5-10 pp per day / kill 38 C; soybean
  32 C / 3 pp / 4 hot days / kill 38 C; small grain 32 C / 4 pp / kill 36 C;
  plus sorghum, sunflower, pumpkin, canola and flower groups.
- `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates` counts hot
  days only while the stand is in `flowering` (lines 156-165), applies graded
  loss through `#floweringHeatYieldFactor` (lines 166-171) and sets
  `heat` as the kill cause at the crop's kill band (lines 247-260). The
  heat-dome band multiplies the factor when the dome is active (lines 172-187).
- The agronomy tick folds the factor into `thermalQuality`
  (`agronomy.ts` lines 2011-2032), persists `floweringHotDays` as telemetry
  (line 1973), and a kill sets `stage: failed` with `cumulativeQuality <= 0.02`
  (lines 1922-1936).
- `FLOWERING_HEAT_RULES` are actually reached: `floweringHeatGroup`
  (`crop-zones.ts` lines 1744-1780) maps crops onto the rule groups and supplies
  the rule stage.

## Gaps for an agent

- **Threshold reachability is not guaranteed.** The warm tail now exists - a
  5% summer heat spike of +5-9 C (`weather.ts` lines 262-267, 1374-1385), a
  +4 C heat regime (lines 1416-1421) and a 6.6-9 C heat-dome uplift
  (`events.ts` lines 382-393) - so the previous "normals top out at 30 C"
  evidence is stale. But no seed or scenario guarantees a hot day inside the
  flowering window, soybean needs four consecutive hot days, and the prompt's
  current note still reports the thresholds unreachable on the audit seeds
  (High, H1).
- **The calibrated band is collapsed.** `floweringHeatYieldFactor` applies the
  midpoint `(min + max) / 2` of each published band (lines 693-695), so corn
  always loses 7.5 pp/day, never 5-10 by severity (Medium, M1).
- **The graded loss is diluted.** Because the factor enters a daily quality
  sample that is averaged over the season (`seasonQualityIndex`,
  `phenology.ts` lines 1027-1060, corn thermal weight 0.17 at line 879), a hot
  day moves final yield by roughly 0.003% and ten hot days by roughly 0.1%;
  only the kill is consequential (High, H4).
- **The rule stage is tautological.** The only caller passes the rule's own
  stage, so `stage !== rule.stage` can never fire; the real gate is the
  hardcoded stand-stage check (Low, L4).
- **The alert is a parallel formula.** `observe-alerts.ts` lines 1350-1357
  re-derive the midpoint and ignore the dome band; the settled factor is never
  persisted (Medium, M5).
- **The alert's remedy does not work.** It recommends irrigation
  (lines 1361-1367), which changes no input to the heat gate (Medium, M6).

## Fix

Interpolate per-day loss by exceedance between the graded and kill thresholds;
persist a cumulative heat survival factor and apply it at harvest so the graded
loss is not averaged away; guarantee a heat event at flowering in at least one
audited seed; and publish the threshold and settled factor to the agent.

## Verdict

**Reachable in code, weakly consequential in play.** The kill is real; the
graded band is collapsed and diluted. No runtime probe was run.
