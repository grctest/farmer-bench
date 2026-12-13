# Stage 4 - Impact bands

Question: do magnitude bands map to real stress on development, flowering and yield, or a notice-only message?

## What the event carries

Every dome record (weather-triggered, campaign step, or tool-armed) carries:

- `impactBandMidpoint = extremeSeverityMidpoint('heat_dome', 'cornPollinationLossPerDay')` = `(0.05+0.1)/2` = **0.075**, plus
- `tMaxUpliftC = round((5 + 4 * severityMagnitude) * 10)/10` (9.0 for catalog `high`, 7.8 for `medium`, 6.6 for `low`).

`tMaxUpliftC` has exactly one reader, the `get_extreme_outlook` tool (`tools/registry/events.ts`). No weather, crop, livestock or apiary system reads it (HD-01). The event therefore has no physical heat footprint; it does not inject multi-day temperatures into `dailyWeather`/`applyClimateRegime`.

## What actually reaches stress

`impactBandMidpoint` is read by `agronomy.ts` (`activeDome` lookup) and passed as `domeLossPerDay` to `evaluateCropKillGates` for whole fields and to `advanceAllZones` for zoned stands. In `crop-kill-gates.ts#evaluateCropKillGates` the dome term applies only when:

- `stage === 'flowering'`,
- the crop has a `FLOWERING_HEAT_RULES` entry (`floweringHeatGroup`),
- `tMaxC >` that crop's flowering threshold, and
- `floweringHotDays >= floweringHeatMinimumHotDays(heatGroup)`.

When it applies, `floweringHeatFactor *= (1 - 0.075)`. That factor then enters `thermalQuality`, which enters `dailyQualityProduct`. At Night the day's quality samples are averaged (`phenology.ts#meanDailyQuality`) and appended to `qualityHistory`; `seasonQualityIndex` rolls them into `cumulativeQuality`, which drives `biologicalYieldPerAcre` and harvest.

So the dome's stress is **real but narrow**: flowering-only, a fixed 7.5% relative cut on the thermal channel, and only while the stand survives.

## What does not happen

- **Severity does not scale the loss (HD-03).** The applied 0.075 is the band midpoint for every dome, and `EVENT_MAGNITUDES.heat_dome` (0.7-1.3) is never consulted on the stress path - only `summarizeEventBreadth` reads it for display. A campaign dome with `rawSeverity: 1` applies the same 0.075 as a low-severity one.
- **Development is untouched.** GDD uses `gddForDay` with crop base/upper temperatures; the dome adds no degree days, no ET, no water demand.
- **No livestock or apiary effect (HD-06).** The `livestockHeatMortality` severity band is unread, and livestock thermal stress reads the day's tMax, not the dome.
- **Kill gate can pre-empt the band.** `FLOWERING_HEAT_RULES.minimumHotDays` is 1 for corn and 2 for pumpkin, so corn flowering on a hot night is killed (`killCause: 'heat'`) on the first hot day; the dome multiplier then has no marginal effect on that stand. Soybean (min 4) can take some dome loss before its kill.
- **Zone stands get no compound factor** (see stage 5), though they do get `domeLossPerDay`.
- **Naming debt.** In `crop-kill-gates.ts` the local `heatDomeTriggerC` actually holds the *crop's* flowering threshold (`FLOWERING_HEAT_RULES[heatGroup.crop].thresholdC`), not a dome constant. The behavior is correct post-remediation but the name still implies a dome coupling.

## Stage verdict

Impact bands map to real stress: partially - one flowering quality channel, fixed magnitude, surviving stands only. Magnitude bands do not map to stress at all, and the advertised temperature and livestock impacts are dead.
