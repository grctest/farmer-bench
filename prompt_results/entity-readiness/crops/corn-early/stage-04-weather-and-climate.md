# Stage 04 - Weather and climate: good and bad

**Stage question:** Does `corn_early` use Celsius GDD on a 10/30 basis to 1,250 C-days, a 10 C soil-temperature gate, a planable flowering date, and stage-correct water, heat, wind, hail, frost and disease losses - and does its shorter season actually buy observable frost escape?

**Evidence base:** source-only; no runtime probe.

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | PASS | source-verified | `get_field_status` publishes stage, GDD, water-stress Ky, ET deficit, flowering projection, frost-escape margin and risk; `get_weather`/climate tools publish weather and regime. |
| Reachable | PASS | source-verified | Weather is generated per tick from seed; no enterprise gate is needed for a field. |
| Executed | PASS | source-verified | `quarterlyCropGdd` and `advanceCropStandTick` run every tick; Ky ET deficit feeds the water channel; flowering heat, hail and frost gates run in `createAgronomySystem`. |
| Effective | PARTIAL | source-verified | The frost-escape projection is real and observable; GDD still accrues on untrafficable ground contrary to the design doc; disease resistance is only a modest pest-sensitivity scaling. |
| Observable & recoverable | PASS | source-verified | Flowering date, Ky stage, frost margin and risk are published; alerts name enabling tools. |
| Settled & durable | PASS | source-verified | Weather losses fold into the persisted `cumulativeQuality` and stand `failed` state; no caller label can clear them. |
| Repeatable & economical | NOT PROBED | - | No multi-season run. |

## Evidence matrix

| Claim | Evidence (file:line / symbol) | Class | Verdict |
|---|---|---|---|
| GDD is Celsius with base 10 / upper 30 | `catalog/data/crops/corn_early.json:5-9`; `engine/phenology.ts:439-462` `gddForDay` | source-verified | confirmed |
| Fahrenheit input is scaled x1.8, never +/-32 | `catalog/crops.ts:56-92` `assertCanonicalGddUnits` | source-verified | confirmed (catalog-load guard) |
| Maturity target is 1,250 C-days, no vernalization | `catalog/data/crops/corn_early.json:7-9`; `vernalizationIncluded` absent from the stand (`crop-completion.ts:1115-1117`) | source-verified | confirmed |
| Soil-temperature gate is 10 C | `engine/timing-curves.ts:45-50` (PLANTING_SLOPES) and `:351-359` (calibrated window) | source-verified | confirmed |
| Cold seedbed is warned and reduces predicted germination | `tools/registry-work-order-planting.ts:1333-1355`; `engine/varieties.ts#germinationFactor` | source-verified | confirmed |
| Flowering date is published from planting and GDD | `engine/phenology.ts:23-50` `predictedFloweringDayFor`; `tools/registry/observability.ts:675-684` | source-verified | confirmed; it is advisory at a fixed 12 GDD/day |
| Crusting emergence loss curve exists | `engine/timing-curves.ts:471-508` `crustingEmergenceLossFraction`; `engine/crop-zones.ts:1584-1602` | source-verified | confirmed |
| Replant trigger exists for corn but **not** `corn_early` | `engine/timing-curves.ts:522-580` (no corn_early key); `engine/crop-zones.ts:1603-1612` | source-verified | gap (F-02) |
| Water-stress Ky is stage-specific (overall 1.3, V6-V12 0.4, VT-R1 1.5, R2-R5 0.8) | `engine/yield.ts:195-217`; stage mapping `:249-291`; ET factor `:308-324` | source-verified | confirmed |
| `corn_early` uses the corn Ky group | `engine/yield.ts:222-246` | source-verified | confirmed |
| Ky ET factor is consumed in the water channel | `engine/agronomy.ts:1939-1947`, `:1948-1952` | source-verified | confirmed |
| Legacy `waterStressFactor` is still called as a cap input | `engine/yield.ts:94-99`, `:180`; called `engine/agronomy.ts:1942` | source-verified | contradicts "no production caller" prose; not a second multiplier |
| Flowering heat loss uses the corn VT-R1 rule for `corn_early` | `engine/crop-zones.ts:1473-1480`; `engine/timing-curves.ts:624-631`, `:699-717`; consumed `engine/agronomy.ts:1795-1822` | source-verified | confirmed |
| Green snap is wind/stage gated | `engine/timing-curves.ts:266-272` | source-verified | confirmed |
| Hail damage is swath- and risk-weighted per field | `engine/weather.ts:1519`, `:1564`; `engine/yield.ts:431` `hailDamageFactor`; consumed `engine/agronomy.ts:1693-1731` | source-verified | confirmed |
| Frost kill is a graded factor at hardiness | `engine/timing-curves.ts:248-263` `frostKillFactor`; `engine/agronomy.ts:1842-1856` | source-verified | confirmed |
| Disease severity scales by profile max loss | `engine/yield.ts:453` `diseaseSeverityYieldFactor`; consumed `engine/crop-completion-harvest.ts:1004-1028` | source-verified | confirmed |
| Variety disease resistance scales pest sensitivity | `engine/crop-completion.ts:1057-1083` (`1 - 0.3 x diseaseResistance`) | source-verified | confirmed; 0.55 gives 0.835 vs 0.82 at 0.60 |
| Frost-escape projection is computed and published | `engine/phenology.ts:60-95`; `tools/registry/observability.ts:851-868` | source-verified | confirmed |
| GDD accrues only while trafficable (design intent) | `lat.md/crops.md:29`; no trafficability argument reaches `quarterlyCropGdd`/`advanceFieldCrop` (`engine/agronomy.ts:1321-1336`, `:1989-2049`) | source-verified | gap (F-08) |
| Solar response scales GDD for long-day crops only | `engine/phenology.ts:1064-1101`; `engine/agronomy.ts:1143-1180` | source-verified | confirmed; corn is day-neutral (`photoperiodResponseClassForStand`) |

## End-to-end trace

1. **Public tool.** `get_field_status` (order 1.5), `get_weather_forecast` (`tools/registry/observe.ts:496`), `get_climate` (`tools/registry/advanced-systems.ts:2362`), `manage_work_windows` (`tools/registry/work-windows.ts:22`); the mutation entries are `plant_field`, `spray_field`, `harvest_field`.
2. **Schema / availability.** All phase `*` or `M/A/E`; weather tools need no farm enterprise.
3. **Handler.** Field status reads the stand's GDD, stage, Ky stage, ET factor and frost projection (`observability.ts:498-1167`).
4. **Engine mutation.** `createAgronomySystem` (`engine/agronomy.ts:1209`) computes local weather (`settleFieldWeatherAndSoil`), `cropGdd` through `quarterlyCropGdd` (`:1321-1336`), water channel through `etWaterQualityFactor` (`:1939-1947`), thermal quality with frost/heat (`:2013-2025`), then `advanceFieldCrop` (`:1989-2049`) folds them into `cumulativeQuality`. Kill gates set `stage: failed` (`:1772-1929`).
5. **Scheduler / Night.** Runs every phase tick in the canonical order (`engine/tick.ts#CANONICAL_SYSTEM_ORDER`); Night closes the quality day.
6. **Observation.** Stand stage, `waterStressKyStage`, `etDeficitFactor`, `floweringHotDays`, `frostDamagePct`, `hailDamagePct`, `predictedMaturityDay`, `frostEscapeMarginDays`, `frostRisk`.
7. **Ledger / NAV.** No cash move for weather loss; the loss is reflected in stand value/NAV through `cumulativeQuality`.
8. **Invariants.** Stand quality history and sensitivities are checked by the invariant hub; sensitivities must sum to 1.

## Source-verified specifics

- The frost-escape thesis is at least observable and mechanically plausible: `corn_early` needs 1,250 GDD versus `corn`'s 1,425, and the variety SKU targets 1,150. `frostEscapeProjectionFor` converts the target to a maturity day at 12 GDD/day and reports the margin against `DEFAULT_FROST_DAY` (290, `engine/crop-zones.ts:191`) shifted by the frost-pocket offset. A mature stand is exempt from the kill gate (`engine/agronomy.ts:1784-1788`), so an earlier finish genuinely avoids a later frost.
- Water stress is the strongest corn-specific signal: Ky 1.5 at VT-R1 and 0.4 at V6-V12, consumed through the single ET-deficit water channel.
- Disease: the 55% resistance value is a real trait but its effect is a small sensitivity reweighting; it does not by itself make `corn_early` materially more disease-prone than every full-season SKU (the 110 RM SKU is rated 45%).

## Gaps

- **F-02 (Medium).** Without a `REPLANT_TRIGGERS.corn_early` row the crusting loss cannot reduce the stand and `get_replant_advice` reports the crop as unsupported.
- **F-08 (Medium).** Design intent says GDD is gated by trafficability (`lat.md/crops.md:29`); the tick has no such gate.
- **F-14 (Low).** `FROST_CROP_HARDINESS_C` gives `corn_early` a +2 C tender entry while `corn` has none (`engine/water-rights.ts:1163-1204`), so spring planting frost gates the early hybrid but not full-season corn - the opposite of a naive reading of "early hybrid escapes frost".
- The frost-escape margin is a calendar projection at a fixed daily GDD, not a weather-updated forecast; the field status labels it advisory (`observability.ts:676-684`).
