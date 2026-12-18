# Stage 4 — Weather and climate, incl. pollination (`sunflower`)

Verdict: **fully functional** (static evidence). Persona seed 42 / realism_v1 / standard
opening / 365-day horizon. All claims source-verified.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| GDD Celsius with 6.7 base / 38 upper / 1,200 target; no vernalization | `sunflower.json:4-10`; `phenology.ts#gddForDay:508` (upper clamp `:528`); `agronomy.ts#quarterlyCropGdd:1174-1181` passes `stand.upperTempC` | source-verified |
| Fahrenheit **degree-days** scale ×1.8, no ±32 offset | `core/units.ts#GDD_FAHRENHEIT_PER_CELSIUS_DAY:172`, `#fahrenheitDaysToCelsiusDays:175` (absolute °F→°C separately at `:152`) | source-verified |
| 38 °C ceiling lets sunflower tolerate heat | `gddForDay` clamps tMax at `upperTempC`; `FLOWERING_HEAT_RULES.sunflower` threshold 36 °C (`:625`) | source-verified |
| `predictedFloweringDayFor` publishes a plan date (advisory) | `phenology.ts:22-71`; exposed in `get_field_status` with assumed-rate marker (`lat.md/crops.md`) | source-verified |
| Crusting / replant / waterlogging / drought / flowering heat / hail / frost / disease | `timing-curves.ts#crustingEmergenceLossFraction:450`, `#replantTriggered:559`, `#floweringHeatYieldFactor:678`; `crop-kill-gates.ts#evaluateCropKillGates`; `weather.ts#FROST_CROP_HARDINESS_C.sunflower=0` | source-verified |
| Hive density + weather change seed set at flowering (live, not a notice) | `bees.ts#pollinationFactor:688` (sensitivity 0.5, density 0.5/ac); `agronomy.ts:1401-1412`; `canonicalPollinationFactor` (`agronomy-field-weather.ts:8`); `crop-completion-harvest.ts#harvestPollinationValueFactor:217` applied `:1377` | source-verified |
| Flowering rain/wind/humidity reach a real pollen-availability gate | `forageWeatherFactor` (`bees.ts:722`) fed tMin/tMax/wind/precip via `canonicalPollinationFactor`; humidity reaches VPD drydown (`harvest-moisture.ts#vaporPressureDeficitKpa`) | source-verified |
| Header crop scope covers sunflower | `equipment.json:828`; `machinery.ts#headerCoversCrop:984` | source-verified |
| Bee-adjacent spray (`beeHazardYieldFactor`) modelled where hives present | `crop-quality.ts#beeHazardYieldFactor:2078`; `crop-completion-harvest.ts#harvestBeeHazardFactor:255`, applied `:1235` | source-verified |
| `cropCoefficient`, `CROP_COEFFICIENT_STAGE_BANDS`, `dailyWeather`, `weatherYearFor` exported | `weather.ts:1737,1728,419,1707` | source-verified |

## Complete trace

- **Public tool / action + schema:** `get_forecast`, `get_field_status` (predicted flowering,
  pollination status, water/nitrogen stress, next enabling tool), `get_crop_guide`
  (`pollinationEffect`, sensitivity), `manage_bees` (hire hive / colony contract), `spray_field`
  (bee-hazard decision), `get_weather_alerts`.
- **Registration / availability:** observability read tools are provider-visible;
  `manage_bees` is offered as enabling tool only when a flowering sunflower stand has a hive
  deficit or bloom-spray risk (`observability.ts:816-827`); spray legality uses persisted
  growth stage and label windows.
- **Handler / engine mutation:** per-tick `createAgronomySystem` samples `dailyWeather`/microclimate,
  computes `cropGdd` (capped at 38 °C), flowering-stage `canonicalPollinationFactor`, heat/kill
  gates via `evaluateCropKillGates`, and folds all into `dailyQualityProduct`
  (`phenology.ts:955,823`). Harvest recomputes pollination from the same hive+weather authority
  and multiplies value (`crop-completion-harvest.ts:1323,1377`); bee hazard multiplies disease
  factor (`:1235`).
- **Scheduler / Night caller:** agronomy system runs each tick including Night; weather events
  (frost/hail/heat/drought) are seeded per field and consumed by kill/quality gates.
- **Persisted state / invariants:** `qualityHistory.pollinationFactor` (bounded 0.85–1.15 by
  invariants), `growthGdd`, hot-day counts, hive contracts; `assertStateInvariants` validates
  pollination factor bounds (`invariants.ts:1219-1222`).
- **Observation / alert:** pollination block, Sclerotinia/head-rot alert, frost/hail/heat notices;
  `get_field_status` names the enabling tool.
- **Ledger / NAV:** pollination changes yield quantity and lot value (via daily quality and
  harvest value factor), not a separate cash event; hired hive cost posts through the apiary
  contract tool.
- **Exact source symbols:** as in matrix.

## Notes

- The `fs25_boosted` flag is discoverable (`get_crop_guide` sensitivity 0.5) and live: a hive
  decision changes seed set. This resolves the prompt's "notice-only boost" concern.
- `FLOWERING_HEAT_RULES.sunflower` uses a provisional 36 °C onset (within the published 33–37 °C
  band); documented estimate/low. Runtime not probed.
