# Stage 04 - Weather and climate: good and bad

**Stage question.** Is soybean development driven by Celsius GDD on a 10/30 °C basis to 1,200 C-days (no vernalization), with a Fahrenheit degree-day input scaled x1.8 and never offset by 32, a flowering date the agent can plan around, and bad weather priced through crusting/replant, waterlogging, stage-specific ET deficit Ky (0.85 overall, 0.5 at R1-R2, 1.1 at R3-R5), flowering heat, hail, frost and disease - including a late-autumn drydown/EMC model and a light-pollination effect that changes set rather than only emitting a notice?

**Path reality.** All of it is wired for whole-field stands. Zone stands advance GDD with quality fixed at 1; frost only zeroes that GDD.

**Verdict: Partially functional.**

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | Weather and stress helpers are exported; units helpers are public. |
| Reachable | Pass | source-verified | Generated weather feeds every field each tick. |
| Executed | Partial | source-verified | Whole-field pass executes every stress channel; zone pass executes GDD only. |
| Effective | Partial | source-verified | Whole-field quality is affected; zone cumulative quality stays 1. |
| Observable & recoverable | Pass | source-verified | `get_field_status` and alerts publish water stress, flowering window and sprout risk. |
| Settled & durable | Partial | source-verified | Harvest moisture/grade consume weather on the whole-field path; zone harvest has no moisture. |
| Repeatable & economical | Pass | source-verified | Seeded weather is deterministic per seed/day/field. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| GDD basis 10/30 C, 1,200 C-days, no vernalization | `src/farmbench/catalog/data/crops/soybean.json` `gdd`; `src/farmbench/engine/crop-zones.ts:139`, `:158` | source-verified | Confirmed |
| GDD is Celsius-days, computed from daily min/max | `src/farmbench/engine/phenology.ts:439-462` (`gddForDay`) | source-verified | Confirmed |
| Fahrenheit degree-days convert by x1.8 with no offset | `src/farmbench/core/units.ts:168-180` (`GDD_FAHRENHEIT_PER_CELSIUS_DAY`, `fahrenheitDaysToCelsiusDays`, `celsiusDaysToFahrenheitDays`) | source-verified | Confirmed |
| Flowering forecast is published | `src/farmbench/engine/phenology.ts:23` (`predictedFloweringDayFor`), stamped at `:399-402` and refreshed at `:671-674`; observed in `src/farmbench/tools/registry/observability.ts:675-680` | source-verified | Confirmed; advisory (constant daily-GDD assumption, documented at `lat.md/crops.md`) |
| Soybean Ky 0.85 overall, 0.5 R1-R2, 1.1 R3-R5 | `src/farmbench/engine/yield.ts:195-217` (`WATER_STRESS_KY`), `:249-291` (`waterStressStageFor`) | source-verified | Confirmed |
| ET-deficit yield factor is the live water path | `src/farmbench/engine/yield.ts:308-324` (`etDeficitYieldFactor`), consumed by `src/farmbench/engine/agronomy.ts:166-181` (`etWaterQualityFactor`) and `:1939-1947` | source-verified | Confirmed |
| Waterlogging stress | `src/farmbench/engine/yield.ts:136-169`; `src/farmbench/engine/agronomy.ts:1735-1746` | source-verified | Confirmed |
| Flowering heat: >32 C, needs 4 hot days, 3%/day | `src/farmbench/engine/timing-curves.ts:624-638` (`FLOWERING_HEAT_RULES.soybean`), `:699` (`floweringHeatYieldFactor`); applied at `agronomy.ts:1795-1809` | source-verified | Confirmed |
| Hail damage | `src/farmbench/engine/yield.ts:431` (`hailDamageFactor`); `agronomy.ts:1704-1731` | source-verified | Confirmed |
| Frost kill | `src/farmbench/engine/timing-curves.ts:248-263` (`frostKillFactor`); `agronomy.ts:840` | source-verified | Confirmed |
| Disease severity | `src/farmbench/engine/yield.ts:453` (`diseaseSeverityYieldFactor`); infection pressure from `crop-zones.ts:1627-1658` and settled at `crop-completion-harvest.ts:1004-1028` | source-verified | Confirmed |
| Crusting emergence loss and replant trigger | `src/farmbench/engine/timing-curves.ts:481-508` (`crustingEmergenceLossFraction`), `:522-532` (`REPLANT_TRIGGERS.soybean` 65,000 / 135,000 / day 161), `:597-614` (`replantTriggered`); consumed at `crop-zones.ts:1579-1612` | source-verified | Confirmed |
| Soybean EMC path | `src/farmbench/engine/calibrated-weather.ts:497-510` (`CALIBRATED_DRYDOWN.soybean`), `:540-555` (`soybeanEmcMoisturePct`); consumed at `src/farmbench/engine/harvest-moisture.ts:270-315` | source-verified | Confirmed (whole-field moisture estimate) |
| Calibrated drydown rate is corn-only | `src/farmbench/engine/calibrated-weather.ts:513-537` (parameter typed `crop: 'corn'`); `harvest-moisture.ts:236-254` returns undefined unless corn | source-verified | Soybean relies on catalog 1-1.5%/day midpoint plus the EMC ceiling |
| Pollination changes set, not just a notice | `src/farmbench/engine/bees.ts:690-715` (`pollinationFactor`), applied to daily biological yield at `src/farmbench/engine/phenology.ts:727-733` and to harvest value at `crop-completion-harvest.ts:1198-1264` | source-verified | Confirmed |
| Soybean is light-pollination dependent | `soybean.json` `pollination_effect: "light"`; `bees.ts:630` | source-verified | Confirmed |
| Zone advance uses only tMin/tMax and GDD scale | `src/farmbench/engine/agronomy.ts:2106-2112`; `src/farmbench/engine/crop-zones.ts:653-693` | source-verified | Divergence: no water/heat/hail/frost-kill/pest/disease quality |

## End-to-end trace

- **Public tools:** `get_field_status`, `get_field_microclimate`/weather reads, `plant_field`, `harvest_field`.
- **Schema / registration / availability:** registry entries; no weather prerequisite.
- **Handler:** agronomy reads `weatherForRunDay` and per-field `fieldWeather`; harvest reads the grain-handling profile plus generated weather for moisture.
- **Engine mutation:** `advanceFieldCrop` folds water, thermal (heat/frost/hail), pest, nutrient, physical and management quality into the daily product (`agronomy.ts:1989-2049`); `phenology.advanceCropStandTick` integrates GDD and closes the day.
- **Scheduler / Night:** agronomy runs every phase; the Night tick accumulates hot days and chilling hours.
- **Observation:** field status publishes Ky, ET deficit, flowering window, sprout risk and pollination.
- **Ledger / NAV:** no direct posting; quality flows into harvested value.
- **Invariants:** quality accumulator and pollination factor bounds are checked (`state/invariants.ts:1095-1118`).

## Source-verified specifics

- `gddForDay` is explicitly Celsius: `((min(tMax, upper) + max(tMin, base)) / 2 - base)`. The Fahrenheit conversion lives only in `core/units.ts` as a degree-day scale, never an offset.
- At the 70 bu/ac ceiling and 60 bu/ac baseline the soybean Ky curve is stage-specific: flowering uses 0.5 (least sensitive) and grain fill uses 1.1 (most sensitive), matching the catalog's `water_sensitivity_peak: pod fill`.
- Flowering heat needs four consecutive days above 32 C, matching the prompt's "more than 3 consecutive days".
- Pollination at zero hives is 0.9625 for soybean (1 - 0.15 x 0.25) and 1.0375 at full hive coverage; this multiplies realized growth and harvest value.

## Gaps

- **High (SBA-01):** zone stands never receive water, heat, hail, frost-kill, disease or pollination quality; the default opening scenario is zoned.
- **Low:** soybean has no calibrated drydown rate; only the EMC ceiling is calibrated (`calibratedDrydownRatePctPerDay` accepts corn only).
