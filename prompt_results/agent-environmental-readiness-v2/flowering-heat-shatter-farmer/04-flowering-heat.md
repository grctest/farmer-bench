# Flowering heat

## Scope

Does a hot day during flowering actually cut grain set via a stage-specific factor, and is it fatal at extreme heat?

## Status

- Evidence class: `runtime-probed` + `source-verified` + `derived`
- Outcome: **the rule and the lethal kill are live and reachable; graded heat is diluted to near-zero, the forecast hides the lethal day, and seed 1's kill is avoidable only by planting late**

## What works

- `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES` defines per-crop threshold, loss band, minimum hot days, kill threshold and kill count:

| Group | Graded threshold | Loss range | Min hot days | Kill threshold | Kill min days |
|---|---:|---:|---:|---:|---:|
| corn/corn_early | 32 °C | 5–10 %/day | 1 | 38 °C | 1 |
| soybean | 32 °C | 3 %/day | 4 | 38 °C | 4 |
| small grain | 32 °C | 4 %/day | 1 | 36 °C | 1 |
| sorghum | 38 °C | 2–4 %/day | 1 | 42 °C | 1 |
| sunflower | 36 °C | 2–4 %/day | 1 | 40 °C | 1 |
| pumpkin | 32 °C | 3 %/day | 2 | 38 °C | 2 |
| canola | 30 °C | 3–5 %/day | 1 | 38 °C | 1 |

- `floweringHeatYieldFactor` evaluates `stage === rule.stage`, `tMaxC > thresholdC` and `hotDays >= minimumHotDays`, then returns `1 - mean(min,max)/100 × hotDays`. `evaluateCropKillGates` in `src/farmbench/engine/crop-kill-gates.ts` calls it only in the `flowering` stage, and the kill gate independently requires `tMaxC > killThresholdC` plus the crop's kill hot-day count.
- Runtime `runTick` probes on seed 1 / `F-001` with the neutral catalog regime:
  - a 38.4 °C day on run day 143 against a `flowering` corn stand returned `stage: 'failed'`, `deathCause: 'heat'`, `cumulativeQuality: 0.02`;
  - day 136 (36.4 °C) and day 150 (37.7 °C) left the stand in `flowering`; day 132 (31.3 °C) did too.
- `floweringHeatYieldFactor` is called by `evaluateCropKillGates` in `crop-kill-gates.ts`; `FLOWERING_HEAT_RULES` is shared with `crop-zones.ts`, `flower-quality.ts` and `events.ts`. `evaluateCropKillGates` is used by both the whole-field agronomy path and the zoned path.
- The event system arms a heat dome only on a hot-day streak (`HEAT_DOME_REQUIRED_HOT_DAYS = 5`, 32 °C), and crop damage is gated by each crop's own `minimumHotDays`, not the dome count. This separation is correct.

## What is broken or missing

### 1. The current "unreachable" caveat is stale — seed 1 reaches lethal heat (FH-05, [High])

`weatherForRunDay` applies a seeded 5 %/day summer heat spike of +5 to +9 °C (`heatSpikeUpliftC` in `src/farmbench/engine/weather.ts`) on top of the climate regime, and `agronomy.ts` feeds that field weather to `evaluateCropKillGates`. On seed 1 with the catalog neutral regime the field crosses the corn kill threshold on **July 21 (day 143, 38.4 °C)**. A derived GDD scan of the legal corn window shows the early planting dates (46, 56, 66, 76) flower across day 143 and die, while late planting (86, 97) flowers after it and survives; `corn_early` shows the mirror image (41–56 survive, 66–76 die). A 30-seed sample (planting × seed, catalog regime) produced 54/180 corn lethal kills (~30 %), so the threshold is reachable for a substantial minority of planting choices and is not a dead branch. This contradicts the pre-supplied note that the thresholds are unreachable; the problem is that the public forecast cannot show the spike (FH-02), not that it cannot happen.

### 2. Graded flowering heat is diluted by ~3 orders of magnitude (FH-03, [High])

`agronomy.ts` and `crop-zones.ts` fold `floweringHeatFactor` into the tick's `thermalQuality` only. `advanceCropStandTick` averages the four ticks into a daily thermal quality and then `seasonQualityIndex` computes an arithmetic mean of each category over the whole season, weighted by the crop's thermal sensitivity (`0.17` for corn). A single hot night with `0.925` only changes the daily thermal mean to `(1+1+1+0.925)/4 = 0.98125`; across ~150 growing days that is a ~0.0125 % shift in the season thermal mean and ~0.002 % in `cumulativeQuality` (which is the harvest yield input). Even a 7-day streak only reaches ~0.02 %. The 5–10 %/day advertised loss is therefore cosmetic; only the binary kill at >38 °C moves revenue.

### 3. No advance warning and no attributeable yield-loss line (FH-02, FH-13, [High]/[Low])

- The public forecast cannot see the heat spike (to [01-orientation.md](01-orientation.md)); the field alert fires after the first hot day and is recomputed inline in `observe-alerts.ts` rather than calling `floweringHeatYieldFactor`.
- `harvestExplainView` reduces flowering heat into the broad `stand-quality` limiter and never prints a `flowering-heat` limiter or a `floweringHotDays` loss share. The agent cannot see how much yield the heat cost, only the post-hoc alert.

### 4. The hot-day counter does not reset and the alert has no stage guard (FH-06, [High])

Details are in [02-stage-tracking.md](02-stage-tracking.md). This compounds finding 2: `floweringHotDays` becomes a season-long monotonic count; the factor can keep falling after multiple heat waves and the alert can keep naming a finished stand.

### 5. Calibration provenance is thin and stale (FH-14, [Low])

The catalog registers a single low-confidence `flowering-heat-threshold-c` of 35 °C (`src/farmbench/catalog/provisional.ts` and `source-register.ts`, "supplemental research notes P1.5", no URL). No per-crop threshold in `FLOWERING_HEAT_RULES` matches that value; the five crop groups are effectively unregistered provisional numbers. The live extreme metadata also disagrees with code: `lat.md/weather.md` says `HEAT_DOME_REQUIRED_HOT_DAYS` is 1 day, the code is 5 (see `src/farmbench/engine/events.ts`), and `CALIBRATED_EXTREMES.heat_dome.liveTrigger.note` says the streak is July-only although the July gate is opt-in (`liveHazardTriggersEnabled`).

## Fixes

1. **Make graded heat consequential at harvest** — carry a per-stand grain-set factor instead of folding the per-tick factor into the season-quality average. For example:
   - in `advanceFieldCrop`/`advanceZoneStandTick`, set a `floweringHeatYieldFactor` (worst or accumulated) on the stand when the stage is `flowering`;
   - in `crop-completion-harvest.ts#applyHarvestCompletion`, multiply `biologicalYieldPerAcre` by that factor (once, at maturity) rather than relying on `cumulativeQuality`;
   - or change the integration so the flowering-window days dominate the thermal-quality mean.
   Add a regression test that a 33 °C flowering day has a material, non-zero harvest revenue effect.
2. **Calibrate and disclose the spike** — the seed-1 kill is a useful planting-date lever if the agent can see it; make the daily heat-spike probability/amplitude visible in the forecast and the crop-guide risk band, and verify the kill-rate band across published seeds. Do not leave the player unable to tell which side of July 21 their anthesis falls on.
3. **Persist the hot-day count correctly** — write `0` on cool days and clear it when the stage leaves `flowering`; add `stage === 'flowering'` to the alert condition (see [02-stage-tracking.md](02-stage-tracking.md)).
4. **Add the limiter and fix the alert authority** — call `floweringHeatYieldFactor` from `observe-alerts.ts`; emit a `flowering-heat` entry in `harvestExplainView` with the stand's accumulated loss share.
5. **Expose the forecast** — fix the public forecast first (see [01-orientation.md](01-orientation.md)), then add a pre-anthesis "projected hot days in flowering" read.
6. **Update the calibration records** — register per-crop threshold evidence or replace `flowering-heat-threshold-c` with the actual group table; correct the heat-dome doc drift and `liveTrigger.note`.

