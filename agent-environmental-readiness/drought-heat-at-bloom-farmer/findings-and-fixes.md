# Findings and fixes — drought-heat-at-bloom farmer

Severity-ranked findings from a source-verified 365-day, fixed-seed audit of the drought/heat apiary loop. "Source-verified" means the symbol, caller trace and state path were read in `src/`; dispatcher/driver probes could not run because the environment injects EIO failures (see folder README). No live model provider was used. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | Climate regimes are inert for the whole scored year: year zero is hard-coded neutral and `get_climate` reports `null`. | 1, 2, 7 |
| F-02 | **Critical** | Drought zeroing is event-gated in crops only; bees never see it and zero rain *raises* `forageIndex`, so dry regimes cannot desiccate nectar. | 1, 3, 6 |
| F-03 | **High** | `CALIBRATED_EXTREMES` heat-dome/drought bands and the `extremeEnabled`/`extremeSeverityMidpoint` helpers are test-only. | 3, 4, 7 |
| F-04 | **High** | `floweringHeatFactor`/`floweringHeatYieldFactor` have no production callers; the live anthesis path is a single-day hard stand-kill and `heat_wave` is non-physical. | 4, 5, 7 |
| F-05 | **High** | Pollination settlement is flat per delivered hive, never heat/drought scaled; a heat-killed (`failed`) stand still counts as delivered. | 5, 6 |
| F-06 | **High** | Honey grade comes from caller args (moisture 17.5, purity 92); `dryStorageSuitability` (temp/humidity) is orphaned, so drought/heat cannot change grade or cash. | 6, 7 |
| F-07 | **Medium-High** | Orientation blind spot: no drought/heat/nectar alert in `buildObservation`, no bee-risk fields in `get_field_status`, forecasts ignore regime/events. | 1, 5 |
| F-08 | **Medium-High** | `applyClimateRegime`/`applyClimateRegimeState` never change relative humidity, and apiary forage has no humidity input. | 2, 3, 6 |
| F-09 | **Medium** | No tool or dispatcher route to select/apply a climate regime; `applyClimateRegime` is a pure engine function and `get_climate` is read-only. | 2 |
| F-10 | **Medium** | Hive placement is one-shot and stand-plan-gated; contract delivery needs a briefed field seam; `get_apiary_quality` requires `colonyId`. | 1, 3, 5 |
| F-11 | **Critical (economic)** | No fixed seed is profitable: −$56,345.94 / −$51,003.25 / −$49,287.78 on seeds 1/2/3; drought/heat hedging cannot change it. | 7 |
| F-12 | Info (works) | Clock, dispatcher, apiary work/settlement, capacity, ledgers, forecasts and NAV are real and reachable. | all |

---

## F-01 — Critical — climate regimes are inert in the scored year

- **Evidence:** `climateRegimeForYear(seed, yearIndex, ...)` returns `'neutral'` before any draw when `yearIndex === 0` (`src/farmbench/engine/weather.ts:402-427`, guard at `:410`). `advanceClimateState` returns the unchanged climate when `clock.yearIndex === 0 && active === undefined` (`weather.ts:554-580`, guard at `:568`), so `createClimateSystem` never writes a regime (`weather.ts:590-606`). `weatherForRunDay` then calls `applyClimateRegime(regional, 'neutral')` (`weather.ts:956-971`). `get_climate` describes and returns an empty regime in year zero (`tools/registry/advanced-systems.ts:1614-1645`). `initialClock()` starts at year 0 (`engine/clock.ts:76-78`) and `advancePhase` only increments it after day 365 (`:122-130`).
- **Effect:** A one-year 365-day run — the benchmark horizon — never sees a drought or heat climate regime regardless of seed. All downstream regime wiring (`applyClimateRegime`, `applyClimateRegimeState`, catalog regime probabilities) is unreachable where the persona needs it.
- **Fix:** Make year-zero regime selection an explicit opt-in scenario flag (so golden no-op hashes stay stable): replace `if (yearIndex === 0) return 'neutral'` (`weather.ts:410`) with a config check, mirror the change in `advanceClimateState` (`:568`) and `get_climate` (`:1623`), and add a seeded test asserting that a dry scenario changes `weatherForRunDay(...).precipMm` and `.tMaxC`. If regimes are intentionally multi-year only, document that and remove them from one-year stress claims.

## F-02 — Critical — drought desiccation never reaches bees; dryness scores as good forage

- **Evidence:** Crop drought zeroing is `isEventActive(state.events, 'drought', ticks)` (`engine/agronomy.ts:521-525`), applied to soil flux/runoff/pollination (`:585,694-702,704-712,737-743`). The apiary system never imports `isEventActive`; it only reads `wx.precipMm` from `weatherForRunDay` (`engine/bees.ts:614-619,737-743`). `forageIndex` (`engine/apiary-quality.ts:181-215`) has no humidity/ET/drought input and its rain score is `1 - precipMm/5` (`:209-210`), so 0 mm scores 1 and >5 mm scores 0 (`:199`). `updateColony` multiplies honey gain by that index (`bees.ts:191-196`).
- **Effect:** A drought event zeros crop precipitation but not bee nectar; a drought regime (if live) would cut rain and therefore *raise* honey gain. The persona's central "dry hot regimes desiccate nectar" mechanic is absent or inverted.
- **Fix:** Add `droughtSeverity` (event severity or regime severity) to `createApiarySystem` (`bees.ts:606-619`) and a `droughtDesiccationFactor` to `forageIndex` (`apiary-quality.ts:181-215`) so zero-rain drought multiplies forage down; carry humidity/ET per F-08. Add a seeded test: drought-season honeyKg < normal-season honeyKg on the same seed with capacity held constant. Also note the crop drought stand-kill gate needs an active event plus five consecutive `waterQuality < 0.15` records (`agronomy.ts:1073-1098`), so a dry regime alone never triggers it.

## F-03 — High — calibrated extremes are test-only

- **Evidence:** `CALIBRATED_EXTREMES` (`engine/calibrated-weather.ts:232-306`) includes `severe_drought` (`yieldLoss [0.4,0.6]`, `:255-260`) and `heat_dome` (`cornPollinationLossPerDay [0.05,0.1]`, `:262-270`). `extremeAnnualProbability` (`:309-317`), `extremeEnabled` (`:320-325`) and `extremeSeverityMidpoint` (`:328-340`) resolve those bands. Caller traces find them only in `tests/unit/engine/calibrated-weather.test.ts:8,113-131`; the file header states the live generator keeps its legacy path and these are band-test/scenario targets (`:1-7`).
- **Effect:** The 1-in-6-year heat dome and 1-in-10-year drought damage bands are never applied to crops or bees. Extreme packs cannot create a downside for the agent to hedge.
- **Fix:** Route `extremeSeverityMidpoint('heat_dome','cornPollinationLossPerDay')` and `extremeSeverityMidpoint('severe_drought','yieldLoss')` into `createAgronomySystem` (`agronomy.ts:508-525`) and `createApiarySystem` (`bees.ts:606-619`), gated by `extremeEnabled` with an opt-in pack. Add band tests that the applied factor equals the midpoint on a forced extreme day.

## F-04 — High — flowering-heat curves are dead; live heat path is a cliff

- **Evidence:** `floweringHeatFactor` (`engine/timing-curves.ts:231-242`) and `floweringHeatYieldFactor` (`:457-475`, with `FLOWERING_HEAT_RULES` at `:426-454`) are called only by `tests/unit/engine/calibrated-agronomy.test.ts:89-98` and `scripts/calibration-report.ts:477`. The live path is `heatStressFactor` in `thermalQuality` (`agronomy.ts:891-898`, `yield.ts:57-67`) plus the hard kill gate `stage==='flowering' && tMax >= upperTempC+6 && thermalQuality < 0.9 → stage:'failed'` (`agronomy.ts:1099-1123`). The `heat_wave` event (0.15/yr, 10 ticks, `catalog/data/events.json:158-162`) is referenced only by `disaster-aid.ts:17`, `insurance-engine.ts:35`, `events-breadth.ts:19`, `weather.ts:978` — no physical consumer.
- **Effect:** A three-day 36 °C bloom loses no calibrated 4%/day yield; crossing 38 °C for one tick destroys the whole stand. Heat waves are notices without apiary consequences.
- **Fix:** Add a bounded consecutive-hot-day counter to flowering stands and call `floweringHeatYieldFactor` from `createAgronomySystem` (`agronomy.ts:731-744,1099-1107`), multiplying quality instead of insta-failing; route `floweringHeatFactor` into bee pollination service. Give `heat_wave` a physical severity via `extremeSeverityMidpoint` (F-03). Add a seeded test for a 36 °C ×3-day bloom.

## F-05 — High — pollination settlement is flat and heat-blind

- **Evidence:** `createApiarySystem` settles contracts at `night` of `endDay` (`engine/bees.ts:964-1020`); delivery requires a seam with `fieldId`, a `cropStand` with `pollinationSensitivity > 0`, and a live colony (`:973-988`); payment is `contract.feeCentsPerHive * fulfilledColonies` (`:991-993`) with a booking-fee fallback (`:994-998`). The heat kill sets `stage:'failed'` but keeps `cropStand`/`cropId` (`agronomy.ts:1109-1123`), so failed stands still pass the delivery test. `CALIBRATED_APIARY.pollinationContractCentsPerHive` is only published as metadata (`:1011-1012`, `calibrated-livestock.ts:293`).
- **Effect:** Heat/drought never reduce settlement cash; a destroyed bloom still earns the full fee. The only settlement variation is colony count.
- **Fix:** Multiply settlement by a heat/drought-aware factor derived from `pollinationFactor` (`bees.ts:403-428`) and the new flowering-heat curve; exclude `stage === 'failed'` from delivery; source the fee from the calibrated band in `nextPollinationOffer` (`tools/livestock/registry-apiary-contracts.ts:71-74`); record `heatLoss`/`droughtLoss` in `settlementNote`. Add a test that a heat-killed bloom pays less than a healthy one.

## F-06 — High — honey grade and cash cannot reflect drought/heat

- **Evidence:** `harvestApiaryHoney` reads `moisturePct` (default 17.5), `floralPurityPct` (default 92) and `crystallized` from args (`tools/livestock/registry-apiary-harvest.ts:157-160`) into `honeyGrade` (`:166-173,185-190`); `valueCents = baseValueCents * lotGradeMultiplier` (`:181`) is posted to inventory and `livestock_sales` (`:238-252`). `dryStorageSuitability` (`apiary-quality.ts:120-159`) consumes temp/humidity/days but has no production caller. `honeyGrade` grade thresholds are fixed (`:62-79`).
- **Effect:** A drought/heat season produces the same default grade A honey and the same per-pound value as a benign season; only quantity can move (and drought does not move it — F-02).
- **Fix:** Derive moisture/purity from colony forage state through `updateColony` (`bees.ts:183-207`); call `dryStorageSuitability` from the harvest tool and apply its downgrade to lot value; allow caller values only as an explicit bounded preview. Add a counterfactual test on cash, not just kilograms.

## F-07 — Medium-High — orientation cannot see drought/heat risk before loss

- **Evidence:** `buildObservation` and `observe.ts` contain zero `drought`/`heat` mentions; the apiary slice is colony stats plus `inBloom` from the static `APIARY_BLOOM_CALENDAR` (`engine/observe.ts:212-225,749-763,959`; `bees.ts:390-400`; `calibrated-livestock.ts:251-280`). `get_field_status` rows omit bloom/nectar/heat/pollination fields (`tools/registry/observability.ts:158-207`). `get_weather_forecast` uses `forecastWeather(seed, day, ...)` built from `dailyWeather` only (`tools/registry/observe.ts:412-449`; `weather.ts:232-285`).
- **Fix:** Add drought/heat/bloom-heat alerts to `apiaryAlerts` (`bees.ts:513`) and `buildObservation`, risk fields to `get_field_status`, and a state-aware forecast that applies `state.climate` and active events. See [stage-1-orientation.md](stage-1-orientation.md).

## F-08 — Medium-High — regimes never change humidity

- **Evidence:** `dailyWeather` computes `relativeHumidityPct` via `relativeHumidityForDay` (`weather.ts:142-146,150-180`) before any regime; `applyClimateRegime` spreads the original value through (`:609-652`, return at `:645-651`) and `applyClimateRegimeState` does the same (`:923-946`, return at `:937-945`). Apiary `forageIndex` takes no humidity (`:181-215`).
- **Fix:** After applying a regime, recompute `relativeHumidityPct = relativeHumidityForDay(seed, day, adjusted)` in both regime functions and in the state-aware forecast (F-07), then feed humidity into forage/storage helpers (F-02, F-06).

## F-09 — Medium — no tool applies a climate regime

- **Evidence:** Source scan of `tools/` finds no `apply_climate`/`set_climate` tool; `applyClimateRegime` is a pure engine function (`weather.ts:609`). The only climate tool is read-only `get_climate` (`advanced-systems.ts:1614-1645`).
- **Fix:** Add a dispatcher-registered scenario/config tool (or scenario file field) that seeds the persisted climate state through `advanceClimateState`-shaped records, with a test that `get_climate` then reports the chosen regime and `weatherForRunDay` reflects it.

## F-10 — Medium — placement and settlement have hidden prerequisites

- **Evidence:** `manageBeesPlace` refuses a second placement (`placementConfigured`, `registry-livestock-bees-actions.ts:55-61`) and requires a stand plan (`:78-86`); contract delivery requires an apiary seam with `fieldId` (`bees.ts:974-975`); `get_apiary_quality` requires `colonyId` (`tools/registry/foundation.ts:574-580`), available through the fallback key set (`tools/input-schema-fallbacks.ts:136-137`).
- **Fix:** Document these prerequisites in tool descriptions and surface missing prerequisites in `apiaryAlerts`/results with `enablingTool` hints (e.g. `reposition`, stand-plan tool). Add a schema-vs-handler parity assertion so required keys are always exposed.

## F-11 — Critical (economic) — no profitable seed

- **Evidence:** `docs/reference/scripted-year-baseline.json`: profitCents −5,634,594 / −5,100,325 / −4,928,778, `profitable:false` on all three seeds, `harvestedCropLots: 1`. `lat.md/validity-evidence#Baselines` records that no profitability floor is enforced because shipped economics do not clear one and that yields/fixed costs need external calibration.
- **Fix:** After F-01–F-06, add a drought/heat counterfactual artifact requiring the managed run to beat the naive run under the same seed; then rebalance starting capital/fixed costs and enforce a published profitability floor in `scripts/check-reference-year.ts` and the validity gates. Do not paper over with arbitrary constants.

## F-12 — Verified working (no fix required)

- `get_apiary_quality`, `get_field_status`, `get_weather_forecast`, `get_climate`, `get_observation` are registered and return real state (stages 1–2).
- `manage_bees` establish/place/feed/water/treat/split/reposition/harvest routes mutate colonies, seams, inventory and ledgers (stages 1, 3, 6).
- Pollination offer/accept/settle and `harvestCapacity`/`extractionLabour`/`honeyGrade` settle real cash despite the calibration gaps (stages 5–6).
- The 1460-tick four-phase clock, canonical system order, dispatcher phase gating and NAV scoring all function (stage 7). [[lat.md/simulation#Phase clock]] [[lat.md/scoring#NAV and outcomes]]

## Recommended fix order

1. **F-01, F-09** — make drought/heat regimes reachable and selectable in the scored horizon.
2. **F-02, F-08** — make drought and humidity actually desiccate bee forage (fix the inverted rain score).
3. **F-03, F-04** — wire calibrated extremes and flowering-heat curves; replace the hard stand-kill cliff with graded, hot-day-scaled loss; give `heat_wave` physics.
4. **F-05, F-06** — make heat/drought reduce pollination settlement and honey grade/cash.
5. **F-07, F-10** — expose risks and prerequisites so an agent can act before the loss.
6. **F-11** — rebalance economics and add profitability + counterfactual gates; only then consider the scenario agent-ready.
