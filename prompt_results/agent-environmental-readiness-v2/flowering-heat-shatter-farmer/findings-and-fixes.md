# Findings and fixes

Severity-ranked, source-only findings for the flowering-heat/shatter lens. No runtime
probe was run.

---

## H-1 - [High] Flowering-heat kill fires at the 32 C loss threshold after one hot day

**Where:** `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates` (heat branch)
with `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES`.

**What happens:** The kill condition is
`stage === 'flowering' && tMaxC > rule.thresholdC && hotDays >= rule.minimumHotDays`.
That is the same threshold and count the graded loss curve uses. Corn and small grain
(`minimumHotDays: 1`, threshold 32 C) die on the first 32.1 C day, and the stand is set
to `failed` with `cumulativeQuality <= 0.02`. The documented physiology is a 5-10%/day
grain-set loss, with fatality reserved for extreme heat.

**Exact fix:** Separate lethality from loss in `FLOWERING_HEAT_RULES`:
add `killThresholdC` (for example corn 38 C, small grain 36 C, soybean 38 C, sorghum
42 C) and `killMinimumHotDays`, and use those in the heat branch of
`evaluateCropKillGates`. Alternatively, set `killCause = 'heat'` only when the graded
`floweringHeatFactor` has reached 0 (or a published floor). Keep the graded factor as the
primary effect.

**Positive regression scenario:** a 33 C day at corn flowering lowers the heat factor
to ~0.925 without killing the stand; a 39 C day for the configured kill count kills it.

**Negative regression scenario:** sorghum at 36 C stays alive and unharmed, as today.

---

## H-2 - [Medium-High] Heat alert threshold is above the corn kill threshold and suggests irrigation

**Where:** `src/farmbench/engine/observe-alerts.ts` (`crop:flowering_heat`, requires
`floweringHotDays >= 2`, `enablingTool: 'get_field_status'`).

**What happens:** Corn and small grain are dead after one hot day (H-1), so the alert
cannot fire before the loss is locked. The message says "irrigate or adjust variety next
season", which is not a rescue for every persona and is not tied to water rights.

**Exact fix:** Raise the alert on the first hot day (or on `heat` kill), carry the current
`floweringHeatFactor`, the crop threshold and the days remaining in the flowering window,
and name a remedy that exists for the run (harvest timing, variety next season, or
irrigation only when water rights exist).

**Positive regression scenario:** a 33 C flowering day raises one alert with factor 0.925 and no kill.

**Negative regression scenario:** a non-flowering hot day raises no flowering alert.

---

## H-3 - [Medium] Declared heat extreme is aspirational; live dome band is much milder

**Where:** `src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES` (heat_dome:
above 35 C for at least 5 July days, flagged aspirational),
`#aspirationalExtremeIds`, and `src/farmbench/engine/events.ts#heatDomeTriggerBand`
(32 C x 1 day), `#HEAT_DOME_TRIGGER_TEMP_C`, `#HEAT_DOME_REQUIRED_HOT_DAYS`.

**What happens:** Two different heat narratives coexist: the declared extreme cannot be
reached by the live generator, and the live dome uses a much weaker band. The
flowering-heat loss threshold is 32 C, so an agent reading the extreme metadata will
expect rarer but more severe heat than the engine can produce.

**Exact fix:** Either calibrate the live generator so the declared trigger is reachable
(or generate a dome that scales to it), or lower the declared trigger to the live band
and label it provisional. Publish the live band beside the declared trigger in
`get_extreme_outlook` by default (currently behind `includeDeclaredTrigger`).

**Positive regression scenario:** a heat-dome year reaches the published live band, and the outlook reports the same numbers the event system enforces.

**Negative regression scenario:** non-dome years keep the seeded arm probability unchanged.

---

## H-4 - [Medium] Flowering projection is fixed-rate; planting steer is blind past 7 days

**Where:** `src/farmbench/engine/phenology.ts#predictedFloweringDayFor` and
`#CALIBRATED_DAILY_GDD`, surfaced in field status; the 7-day forecast limit is
`src/farmbench/engine/weather.ts#forecastWeather`.

**What happens:** The only anthesis projection assumes a constant daily GDD, and the
weather forecast covers at most 7 days, while anthesis is typically weeks away. An agent
cannot compare candidate planting dates against the likely heat window, which is the
persona's core decision.

**Exact fix:** Add a weather-driven flowering projection: run `gddForDay` over the
climate-regime normal sequence (or the persisted regime plus catalog normals) for each
candidate planting day, return a p10/p50/p90 anthesis day and the expected hot-day
exposure, and expose it in `get_field_status` (or a `get_flowering_risk` read). Label it
advisory with its uncertainty.

**Positive regression scenario:** shifting planting 14 days later moves the projected anthesis by roughly the same number of thermal days and changes the projected hot-day count when a heat window exists.

**Negative regression scenario:** with no stand, the projection returns null rather than a fabricated date.

---

## H-5 - [Medium] Shatter is a harvest-delay penalty, not a standing-crop loss

**Where:** `src/farmbench/engine/timing-curves.ts#shatterLossFactor` (`daysDelayed === 0`
returns 1), applied in `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`.

**What happens:** Late dryness only matters if the agent delays harvest; a stand cut on the first mature day loses nothing even at very low moisture. The prompt's question - does dryness reduce standing crop *before* harvest - is therefore answered no.

**Exact fix:** If standing shatter is intended, accrue it daily on the stand after
physiological maturity: persist a `shatterLossPct` from
`shatterLossFactor(moisture, daysPastMaturity)` each Night (or decrement biological
yield), and use the accumulated value at harvest instead of recomputing from the final
delay. If the delay-only design is intended, document it explicitly in the tool
description and `lat.md`.

**Positive regression scenario:** a mature stand left 7 days in dry weather harvests less than the same stand cut on day 0, even if the final moisture is identical.

**Negative regression scenario:** a stand with zero delay keeps factor 1 and is bit-identical to today.

---

## H-6 - [Low] `floweringHeatFactor` is a corn-only legacy wrapper with no production caller

**Where:** `src/farmbench/engine/timing-curves.ts#floweringHeatFactor`.

**What happens:** It always delegates to the corn rule and corn stage; the live path is
`#floweringHeatYieldFactor` through `crop-kill-gates.ts`. Keeping both invites a caller to use the wrong one.

**Exact fix:** Mark it advisory in the export docs (like `waterStressFactor`), or remove it from the public engine surface. Do not add a second multiplier.

**Positive regression scenario:** no change to settlement.

**Negative regression scenario:** a caller that still imports it gets a compile error if removed, forcing the migration.
