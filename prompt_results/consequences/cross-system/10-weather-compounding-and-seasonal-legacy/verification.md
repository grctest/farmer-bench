# Verification

Run identity: seed 1 (repeats 2, 3), ruleset `realism_v1` (sole), opening `standard`, observability `full`, livestock detail requested `herd` (engine `individual`), perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 for legacy).

## Method

Source-only reads of weather, climate, field-settlement, soil, water, pest, perennial, livestock and scoring modules; caller checks by content search. No app, dispatcher probe, tests, lint, typecheck, `lat check` or provider was run. Prior prompt_results were not used as current truth.

## Source-derived checks

| Check | Method | Result |
|---|---|---|
| Weather is deterministic and seed/day/stream-keyed | read `weather.ts#dailyWeather`, `core/rng.ts#uniform` | pass |
| Regime shifts are applied at settlement | read `applyClimateRegime`, `agronomy-field-weather.ts:132-143` | pass |
| Every gate read uses the same regime authority | read `water-operations.ts:287`, `crop-operations.ts:1022`, `crop-completion-harvest.ts:1189`, `scheduler/index.ts:575`, `observe-views.ts:2444`, `weather.ts:603` | **fail** (F10-03) |
| Frost gate parity assertion live | read `water-operations.ts:804` caller | pass (but it asserts two regime-blind paths) |
| Hail swath is per-field geometry | read `hailSwathIntensity` (`fieldLocationFromId`) | pass |
| Hail damage bounded | read `hailDamageForField` | pass |
| Compound steps create real events | read `events.ts:875-920` | pass for steps within the year |
| Compound campaign survives year boundary | read `compoundDisasterSchedule`, `activeCompoundDisasters`, `armDisasterCampaign` | **fail** (F10-01) |
| Second hazard compounds multiplicatively (no explicit amplifier) | read `phenology.ts#dailyQualityProduct`, `weather-compound-disasters.ts:196-216` | pass by design |
| Soil water flux is the sole tile-drainage writer | read `soil.ts#updateSoilWithFlux`, `tile-drainage.ts#tileDrainageForSoilWater` | pass |
| Tile blowout stamps and repairs | read `applyTileBlowout`, `agronomy-field-weather.ts` | pass |
| Burst pipe is billed once | read `agronomy-charges.ts`, `water-rights.ts#clearBurstFromField`, `infrastructure.ts:658-670` | pass |
| Winterisation stamps | read `winterisationStatus`, `water-rights.ts` | pass |
| Livestock heat/cold reaches welfare and sale gate | read `HEAT_DANGER_THI`, `heatIntakeFactor`, `waterFreezeFraction`, `herdWelfare`, `livestockSaleGate` | pass |
| Pest pressure advances and rotation legacy reads prior years | read `advancePestPressure` (caller `agronomy.ts`), `yearsSinceCrop`, `rotationPathogenPressure` | pass |
| Perennial factor persists across years | read `perennialBlockFactor` (callers `agronomy.ts`, `perennial-blocks.ts`), `recordBlockYield` | pass |
| Deep-compaction carryover applied to state | read `deepCompactionCarryover`, `deepCompactionCarryoverAlerts`, `scoring.ts:643` | **fail** (F10-02) |
| Forecast never mutates state | read `forecastWeather`, `forecastWeatherWithConfidence`, `forecastIntervalCoverage` | pass (pure) |
| Year boundary clears no weather legacy | read field/herd/block state readers | pass |

## Replay and year-boundary assertions (source-derived)

- Weather draws are stateless functions of seed/stream/day/phase/index, so replaying a day reproduces it exactly.
- Campaign event ids include `yearIndex`, so a step is a distinct event per year (the F10-01 repetition) and cannot be double-created within a year.
- Insurance prevented-planting keys include the year; repair records are cleared only by their repair action.
- Soil water, compaction, pest pressure, perennial history and herd condition have no year-indexed reset branch.

## Authorized probe evidence

None. No probe was authorized.

## Not re-probed

- Exact 365/730-day hashes and realized losses.
- Whether a specific opening farm experiences each hazard within a year.
- Runtime absence of harness faults across multiple seasons.
