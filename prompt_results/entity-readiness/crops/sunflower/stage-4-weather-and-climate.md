# Stage 4 — Weather and climate: good and bad (`sunflower`)

**Stage verdict: Partially functional.** Celsius GDD, the 38 °C ceiling,
flowering-stage pollination and bee-hazard spray penalties are live; the
calibrated flowering-heat loss path has no sunflower entry.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate | Result |
|---|---|---|---|---|
| GDD canonical Celsius, °F scales ×1.8 (no ±32) | `catalog/crops.ts:54` `assertCanonicalGddUnits`; `core/units.ts#GDD_FAHRENHEIT_PER_CELSIUS_DAY`/`celsiusDaysToFahrenheitDays`; `phenology.ts:254` `gddForDay` | source-verified | Effective | pass |
| 6.7/38 °C, 1,200 °C-days, no vernalization | `catalog/data/crops/sunflower.json:4-10`; `crop-completion.ts:648` only sets `vernalizationIncluded` for vernalized crops | source-verified | Effective | pass |
| `predictedFloweringDayFor` publishes a plan date | `phenology.ts:13-33`; stored on stand; exposed at `tools/registry/observability.ts:303` `predictedFloweringDay` | source-verified | Observable | pass |
| Crusting / replant from heavy rain | `timing-curves.ts:363` `crustingEmergenceLossFraction`, `:425` `replantTriggered`; stand fields at `observability.ts:295-297` | source-verified | Effective | pass |
| Hail / frost / waterlogging | `yield.ts:385` `hailDamageFactor`; `soil.ts#waterStress`; `timing-curves.ts#frostKillFactor`; `agronomy.ts:1115-1132` `hardinessThresholdC` + frost guard | source-verified | Effective | pass |
| Flowering heat (`floweringHeatYieldFactor`) | `crop-zones.ts:1192-1215` `floweringHeatGroup` maps only corn/corn_early/soybean/small grains; `timing-curves.ts:451-473` `FLOWERING_HEAT_RULES` has no oilseed | source-verified | Effective | **fail — SF-06** |
| Hive density and weather change seed set | `agronomy.ts:722-733` flowering-stage `canonicalPollinationFactor`; `crop-completion.ts:1129-1147` harvest pollination → `settledValueFactor`; `agronomy-field-weather.ts:8-31`; `bees.ts:457-473` sunflower [0.5 hives/ac, 0.7 sensitivity], `:498` `pollinationFactor` | source-verified | Effective | pass |
| Weather at flowering reaches a real gate | `agronomy-field-weather.ts:20-24` mean temp/precip/wind → `forageWeather`; `:25-30` feeds pollination factor | source-verified | Effective | pass |
| Header crop scope covers sunflower | `catalog/data/equipment.json:710` corn header `crop_scope` includes sunflower; `machinery.ts:527` `headerCoversCrop`; used at `registry-work-order-activation.ts:837` and `machinery-configure.ts:125` | source-verified | Reachable | pass |
| Bee-adjacent spray risk | `crop-completion.ts:1090-1106` `beeHazardYieldFactor` applied for any crop with a bloom insecticide + foraging colonies, incl. sunflower | source-verified | Effective | pass |
| Oilseed self-heating weather path | `storage-logistics.ts:441-456` `siloHeatingRisk` is generic (>20% moisture, >20 °C, >24 h); not oilseed-specific and unreachable for lb lots | source-verified | Effective | **fail — SF-01/SF-03** |

## Full trace

- **Public tool/action + exact schema.** `get_forecast`/`get_climate`
  (`tools/registry/advanced-systems.ts#advancedSystemsToolEntries`),
  `get_field_status` (`observability.ts:185`), `get_observation`
  (`observe.ts:263`), `spray_field` (required args
  `field_id|fieldId`, `product_id|productId`, `rate_l_ac|rateLPerAc` at
  `registry.ts:267-271`), `manage_bees action:place` (apiary domain) to supply
  hives, `plant_field`/`harvest_field` for header binding.
- **Registration / availability.** `TOOL_REGISTRY` `registry.ts:380-429`;
  uniqueness guard `:432-441`; `availableToolsForState` `:498-517`;
  `providerVisibleTools` `:520-522`. No duplicate registration for these
  names (source-verified). `get_field_status` is phase `*` and always visible.
- **validateToolArgs / normalizeToolArgKeys.** `dispatcher.ts:1169` and
  `:1387`; `registry-types.ts#TOOL_ARG_ALIASES` maps snake_case field/crop ids;
  `spray_field` closed required-alternative schema `registry.ts:351-375`.
- **invokeTool → handler.** `dispatcher.ts:798/881`; weather read handlers in
  `registry/advanced-systems.ts`; observation handler `observe.ts#buildObservation`.
- **Engine mutation.** `dailyWeather`/`forecastWeather` (`weather.ts`) seed the
  day; `agronomy.ts:711-733` computes crop GDD and pollination and folds them
  into daily quality (`phenology.ts:541-562` `dailyQualityProduct`);
  `crop-completion.ts:1129-1147` recomputes pollination at harvest into lot
  value. `timing-curves.ts:363/425` drive crust/replant stand state.
- **Scheduler / Night caller.** `agronomy.ts#createAgronomySystem` inside
  `tick.ts#runTick` canonical order; `weather.ts#createClimateSystem` is the
  sole regime authority (`lat.md/weather.md:29`); `events.ts#createEventSystem`
  stages hail/frost/heat events.
- **Persisted state + invariants.** `cropStand.gddAccrued`, `stage`,
  `predictedFloweringDay`, `floweringHotDays`, `hailDamagePct`,
  `frostDamagePct`, `cumulativeQuality`, quality ledger; `state/invariants.ts`
  checks stand quality-ledger and sensitivities-sum-to-one, and bounds
  pollination factor to 0.85–1.15 (`:683-686`).
- **Observation / alert.** `get_field_status` publishes `floweringHotDays`,
  `predictedFloweringDay`, `hailDamagePct`, `frostDamagePct`, `waterStressKyStage`,
  `etDeficitFactor` (`observability.ts:300-305`); `get_observation` carries
  weather/deadline alerts and enabling tools.
- **Ledger / NAV settlement.** Weather damage reaches lot value through
  `quality.valueFactor` at `crop-completion.ts:1138-1184`; pollination and
  bee-hazard terms multiply the settled value; growing crop value marked by
  `crop-valuation.ts#growingCropValueCents` with the single haircut authority
  `scoring.ts#FORCED_LIQUIDATION_HAIRCUTS`.
- **Evidence class.** All source-verified; no runtime probe.

## Notable gaps

- **SF-06 (High):** `floweringHeatGroup('sunflower') === undefined`, so the
  documented flowering-heat yield factor never fires for this crop even when
  a hot flowering window occurs. The 38 °C GDD ceiling still caps development,
  but this is not the advertised heat-loss mechanic.
- **SF-03 (Medium):** the oilseed self-heating note is a generic predicate and
  an unimplemented event proposal (`storage-logistics.ts:488-523`), not an
  oilseed-specific accelerated rot path (see stage 11).
