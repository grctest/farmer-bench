# Stage 4 — Weather, Celsius GDD and the flowering gate

**Result: partially functional** (CF-A3 Medium; rain-on-bloom not priced). Gates E/R/X/F/O/S pass; P partial.

## Trace

| Layer | Current evidence |
|---|---|
| Public tool / action | `get_crop_guide`, `get_field_status`, `get_observation` (weatherOutlook/forecastOutlook), `get_extreme_outlook`, `manage_work_windows`, `scout_field`, `irrigate_field`. |
| Exposed / schema | Registered once; read tools phase `*`; no caller-supplied GDD basis or Fahrenheit flag is accepted. |
| Reachable | `dailyWeather`/`weatherForState` generate seeded daily tMin/tMax/rain/RH/wind; `agronomy.ts` consumes the persisted climate regime. |
| Handler / engine | `phenology.ts#gddForDay` uses Celsius base/upper (`(min(tMax,upper)+max(tMin,base))/2 - base`), no ±32; `core/units.ts#GDD_FAHRENHEIT_PER_CELSIUS_DAY=1.8` and `#fahrenheitDaysToCelsiusDays` are the display-conversion authority (`catalog/crops.ts#60-89` documents ×1.8, never ±32). `stageForStandGdd` holds flowers at `flowering` from `0.5×650` GDD; `advanceCropStandTick` is the live per-day stand authority (the prompt-named `advanceStandDayWithClimate` is test-only). |
| Flowering gate | `flowerStandHarvestReady` (`phenology.ts#402`) → `flower-contract.ts#flowerHarvestReady`: `stage==='flowering' && cutsThisYear < expectedCutsPerYear && flowerCutWindowAllows(day, windows)`. Called at booking (`registry-work-order-harvest.ts#283`) **and** at completion (`crop-completion.ts#1403`), so advisory GDD cannot alone unlock a cut. |
| Forecast | `phenology.ts#predictedFloweringDayFor` publishes an advisory calendar day at `CALIBRATED_DAILY_GDD` (not a weather forecast); `get_field_status` publishes it with an advisory label. |
| Bad-season losses | Crusting `timing-curves.ts#crustingEmergenceLossFraction/#replantTriggered`, drowning and hail via `crop-kill-gates.ts#evaluateCropKillGates` (flower hardiness 2 C), dryland ET deficit `yield.ts#WATER_STRESS_KY/#etDeficitYieldFactor`, `agronomy.ts#waterStressKyDiagnostics` (live diagnostics), flowering heat `timing-curves.ts#FLOWERING_HEAT_RULES` consumed by `flower-quality.ts#flowerHarvestGrade`, rain-on-open-blooms — **absent** (CF-A3). |
| Persisted state / invariants | `stand.gddAccrued`, `growthGdd` history, `floweringHotDays`, `cutting.cutsThisYear/windows`; invariant block at `state/invariants.ts#1146-1176`. |
| Observation / alert | `get_field_status` publishes stage, GDD, predicted flowering day, cut ledger; frost/hail/window alerts with enabling tools. |
| Ledger / NAV | Weather damage reaches realised yield/grade and thus lot value and ledger revenue; no caller flag changes it. |
| Evidence | **source-verified**. |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| GDD is Celsius, no ±32 | `phenology.ts#gddForDay`; `core/units.ts#GDD_FAHRENHEIT_PER_CELSIUS_DAY=1.8` | source-verified |
| `per_cut` target 650 C-days with 5/30 C base/upper consumed | `crop-completion.ts#applyPlantCompletion` (gddTarget from `crop.gdd`); `phenology.ts#gddForDay/#stageForStandGdd` | source-verified |
| Four cuts reachable inside 365 days | `cut_flowers.json` windows months 6-9; `stageForStandGdd` flowering at 325 C-days; reset at `crop-completion.ts#1631-1643` — source arithmetic supports four monthly cuts with an Apr/May planting | source-verified |
| Maturity at `flowering` unlocks a cut | `flowerStandHarvestReady` at booking and completion | source-verified |
| Heat downgrades grade | `timing-curves.ts#FLOWERING_HEAT_RULES`, `flower-quality.ts#flowerHarvestGrade` | source-verified |
| Hail/frost/waterlogging/heat reach yield/grade | `crop-kill-gates.ts#evaluateCropKillGates`, `yield.ts#WATER_STRESS_KY/#etDeficitYieldFactor`, `flower-quality.ts#evaluateFlowerQuality`, `flower-contract.ts#flowerHarvestReady` | source-verified |
| Rain on open blooms reduces grade — **missing** | `crop-completion.ts#applyFlowerHarvestCompletion` hardcodes `rainDamagePct: 0` (1455); `flower-quality.ts#FlowerQualityInput` has no rain field | source-verified |

**Finding CF-A3 (Medium)** — rain damage at cut is hardwired to zero. Exact file/symbol
fix and positive/negative regressions in `findings-and-fixes.md`.
