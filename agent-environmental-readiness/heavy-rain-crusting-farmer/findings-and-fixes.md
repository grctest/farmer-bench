# Findings and fixes — heavy-rain crusting farmer

Severity-ranked findings from a source-verified audit of the rain-crusting operational loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`. The intended fixed-seed dispatcher/driver probe could not run because this environment injects `EIO reading ...` failures on many `src/**` files for every available `bun` binary; no live model provider was used. Profit findings rest on the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | Calibrated crusting/replant helpers are dead code: no production caller applies emergence loss. | 1–4, 6 |
| F-02 | **Critical** | No emerged-population state; population trigger unreachable; replant gated on `stage:'failed'` only. | 4–6 |
| F-03 | **High** | Daily rain generator tops out near 12 mm/day (17 mm wet) vs a >25 mm/48 h threshold; calibrated Gamma generator unused. | 3 |
| F-04 | **High** | All wet-soil/crust/drown gates read a static `soil.saturation` of 0.415–0.51 and can never fire. | 1–3 |
| F-05 | Medium-High | `calibratedPlantingSoilTempGate` dead; live soil-temperature gate warn-only (blocking only as a zoned advisory). | 2 |
| F-06 | Medium-High | No crust/emergence/population/replant observation or alert; `soilTrafficabilityReason` never surfaced. | 1, 4, 5 |
| F-07 | Medium | Replant economics is advisory-only inside a rejection; no enabling tool; feasibility never gates the work order. | 4, 5 |
| F-08 | Medium | Final stand population is frozen at the seeding rate; crust cannot reach yield or harvest reconciliation. | 6 |
| F-09 | **Critical** | No fixed seed is profitable; crust play cannot move NAV; no crust scenario/driver exists. | 7 |
| F-10 | Info (works) | Orientation reads, planting binding/seed charging, work orders, harvest settlement, failed-stand replant, 1460-tick clock, dual-basis scoring. | all |

---

## F-01 — Critical — calibrated crusting helpers are dead code

- **Evidence:** `crustingEmergenceLossFraction` (`src/farmbench/engine/timing-curves.ts:358-385`), `crustingStandFactor` (`:192-204`), `CRUSTING_EMERGENCE` (`:348-355`), `REPLANT_TRIGGERS` (`:392-403`), and `replantTriggered` (`:406-423`) have no production callers. The only imports outside `timing-curves.ts` are `tests/unit/engine/calibrated-agronomy.test.ts:14-17,67-85`. `createAgronomySystem` (`src/farmbench/engine/agronomy.ts#createAgronomySystem`) never imports them; its quality fold (`:1000-1022`) and kill-gate chain (`:1023-1111`) contain no crust term.
- **Effect:** a post-planting heavy-rain day applies no emergence loss, reduces no stand, and prints no crust notice. The persona's entire edge is inert. `[[lat.md/crops#Planting timing and weather losses]]` describes these helpers as if live.
- **Fix:** add a bounded 48-hour per-field rain accumulator to the field/crop-stand seam; in the agronomy tick, for stands in `planted`/`emergence`, call `crustingEmergenceLossFraction(rain48h, field.soil.texture)` and multiply emerged population by `1 − loss`; record the event on the stand. Route the legacy `crustingStandFactor` through the same caller or delete it so there is one live curve. Add a seeded integration test (not just a helper unit test) asserting a lower emerged stand after a >25 mm/48 h event.

## F-02 — Critical — no emerged population; trigger and replant gate unreachable

- **Evidence:** no `plantsPerAcre`/emerged field exists in `state/field-state.ts`, `phenology.ts:43,100`, or `observe.ts:172-187`. `populationFactor` is a ≤1 seed-rate ratio fixed at planting (`registry-work-order-planting.ts:310`, `crop-completion.ts:463-469`, invariant `invariants.ts:595-597`). `replantTriggered` needs absolute plants/acre and is never called.
- **Replant gate:** `registry-work-order-planting.ts:129-137` returns `FIELD_OCCUPIED` unless `stage === 'failed'`; `crop-completion.ts:447-451` permits replacement only for `replant === true && stage === 'failed'`. Kill causes are frost/drown/hail/drought/heat (`agronomy.ts:1023-1111`), none driven by crust. The scripted driver states the same rule (`scripted.ts:431-443`).
- **Fix:** add `emergedPlantsPerAcre`/`targetPlantsPerAcre` to `CropStandState`; evaluate `replantTriggered` in the agronomy tick and persist `replantRecommended`; widen both tool and settlement gates to `failed || replantRecommended` while keeping `replant:true` as explicit agent intent. Add a test that a crust-thinned corn stand at 10,000 plants/acre before DOY 145 replants in one `plant_field` call.

## F-03 — High — rain generator cannot produce crusting-intensity events

- **Evidence:** `dailyWeather` (`weather.ts:103-148`) sets `precipMm = (MONTHLY_NORMALS.precip / daysInMonth) * rainIntensity`, with `rainIntensity = 4*(0.6+0.4*u2)/1.28` (`RAIN_INTENSITY_MEAN = 1.28`, `:92`). Max multiplier ≈3.125 gives hard daily ceilings of ~8.3 mm (Apr), ~10.6 mm (May), ~12.0 mm (Jun); the wet regime's ×1.45 (`:624-628`) reaches ~17.4 mm. `gammaPrecipMm` / `PRECIPITATION_GAMMA` (`calibrated-weather.ts:143-181`) are imported only by `tests/unit/engine/calibrated-weather.test.ts:15,89-95`.
- **Effect:** even after F-01 is wired, crust events would be vanishingly rare; the persona cannot practice its strategy.
- **Fix:** generate wet-day amounts with `gammaPrecipMm` (summer convective shape 0.65/scale 18.2; spring stratiform 0.88/9.5) inside `dailyWeather` or `weatherForRunDay` (`weather.ts:954-969`), preserving the `weather` RNG stream; add a fixed-seed assertion that ≥1 post-planting 48-hour window exceeds 25 mm by day 90.

## F-04 — High — wet-soil gates read a static saturation constant

- **Evidence:** `SOIL_NITROGEN_BASELINES` pins `saturation` to 0.415–0.51 (`soil.ts:88-130`); `createSoil` copies it once (`:177-203`) and `updateSoilWithFlux` (`:345-430`) never recomputes it. Gates: roll `tooWet = field.soil.saturation > 0.85` (`crop-operations.ts:1134`, `crustPenalty` at `:1154`), `downForceEstablishmentFactor` wet branches (`crop-interventions.ts:92-94`), and drown-out `saturation >= 0.99` (`agronomy.ts:1061`).
- **Effect:** all three are permanently false; the only production "crust penalty" (roll on wet ground, 0.97 at `crop-operations.ts:1160-1170`) never fires, and heavy rain alone cannot drown a stand.
- **Fix:** compute dynamic water-filled pore space `waterMm / (saturation * 1000)` (or reuse the `fraction` in `isTrafficable`, `soil.ts:448-456`) at each gate; add a regression test that a heavy-rain day flips `tooWet` and applies the roll debit.

## F-05 — Medium-High — soil-temperature gate dead or advisory-only

- **Evidence:** `calibratedPlantingSoilTempGate` (`timing-curves.ts:330-342`) has no caller outside tests. The standard path emits a non-blocking `cold_seedbed:<T>C` warning (`registry-work-order-planting.ts:600-608`) and uses `germinationFactor` for `settlementRisk` (`:609-613,850-859`); `soilTemperatureGate` (`timing-curves.ts:177-189`) is called only in the zoned path (`crop-zones.ts:305`), also warn-only. [[lat.md/engine-support#Effects and commands]]
- **Fix:** call the calibrated gate in `createPlantingWorkOrder` for `corn`/`soybean`/`spring_grain` (map via `calibratedPlantingCropForCrop`, `timing-curves.ts:300-307`) with an explicit documented override; return a domain rejection carrying `enablingTool`, or at minimum promote `cold_seedbed` to an observation alert.

## F-06 — Medium-High — no crust/population observation or alert

- **Evidence:** `FieldObservation` (`observe.ts:172-187`) exposes only soil water/temp/trafficability/GDD/stage; `buildObservation` alert assembly (`observe.ts:930-960`) has ~30 domain alert sources but none agronomic-weather or stand-population. `soilTrafficabilityReason` (`soil.ts:322-326`, alias `:342`) has no callers. No tool exposes `replantEconomics` except the `REPLANT_REQUIRED` rejection (`registry-work-order-planting.ts:145-161`). [[lat.md/tools#Observations]]
- **Fix:** add `rainMmLast48h`, `crustLossPct`, `emergedPlantsPerAcre`, `targetPlantsPerAcre`, `replantRecommended`, and `trafficabilityReason` to `FieldObservation` and populate from the new accumulator; add `standAlerts()`/`crustingAlerts()` to `buildObservation` with `enablingTool:'plant_field'` and `replant:true`.

## F-07 — Medium — replant economics advisory-only and feasibility unchecked

- **Evidence:** `replantEconomics` (`timing-curves.ts:616-676`) has exactly one production caller — the `REPLANT_REQUIRED` rejection data (`registry-work-order-planting.ts:37,145-161`). `replantFeasible` (`:581-600`) is otherwise uncalled outside `replantEconomics` and `crop-zones.ts:623`. No `enablingTool` is returned with the advisory.
- **Fix:** add a `get_replant_advice` read tool that calls `replantEconomics` with state-derived GDD/price/seed cost and returns the exact `plant_field` arguments; include `enablingTool` in the rejection; reject or flag replant work orders whose `replantFeasible` check fails.

## F-08 — Medium — final population frozen at planting; no crust settlement

- **Evidence:** `yieldPotential` (`yield.ts:14-21`) multiplies `populationFactor`, but the value written into `createCropStand` (`crop-completion.ts:640`) is the seeding-rate ratio from `:463-469` and is never mutated by the agronomy tick. Harvest uses `biologicalYield(stand.yieldPotentialPerAcre, stand.cumulativeQuality)` (`crop-completion.ts:786-789`), which has no crust input. No `crustLossPct` field is persisted anywhere. [[lat.md/crops#Yield and harvest]]
- **Fix:** derive `populationFactor` from emerged stand after F-02, or add a clamped `crustEmergenceFactor` to the `physicalQuality` product (`agronomy.ts:1000-1022`); persist and echo a `crustLossPct` reconciliation in harvest result data and `buildObservation`; add a property test comparing crusted vs control NAV/yield.

## F-09 — Critical — no profitable fixed seed; crust play cannot move the score

- **Evidence:** `docs/reference/scripted-year-baseline.json`: seeds 1/2/3 profitCents −5,634,594 / −5,100,325 / −4,928,778, all `profitable:false`, one harvested lot. `README.md:3-7` and [[lat.md/validity-evidence#Baselines]] state fixed costs/yield need external calibration and no profitability floor is enforced. Since F-01/F-08 make crust invisible to yield, even perfect crust play leaves NAV unchanged.
- **Fix:** after F-01–F-04 and F-08 land, add a crust-vs-control counterfactual asserting lower NAV in the crust arm and recovery after replant; rebalance fixed draw/rent/capital or yields and enforce a published profitability floor in `scripts/check-reference-year.ts` and the V-gates; add a `crust_response` lifecycle driver/scenario publishing its score band. [[lat.md/validity#Calibration and performance]]

## F-10 — Info (verified working, no fix required)

- `get_field_status` / `get_fields` reads (`observe.ts:172-187,670-690`), `get_weather_forecast` (`tools/registry/observe.ts:412,440-475`), and `get_climate` (`tools/registry/advanced-systems.ts:1615-1642`).
- Live trafficability simulation and write-back (`agronomy.ts:789-802,859`; `soil.ts#isTrafficable:448-456`).
- `plant_field` registration/activation (`field-work.ts:141-171`; `registry-work-order-planting.ts:755-777`): machine+operator bind or queue, and seed is not consumed for a failed activation.
- Planting and harvest work-order settlement into stands and graded lots (`crop-completion.ts:447-455,486-596,786-824`).
- Replant of a `failed` stand with fresh window effects (`registry-work-order-planting.ts:125-137`; `crop-completion.ts:633-664`) at a second seed cost.
- Four-phase/365-day clock (1460 ticks; `clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`), dual-basis scoring (`scoring.ts#scoreFarmRun`), and standard/ruleset separation ([[lat.md/architecture#Rulesets and comparability]]).

## Recommended fix order

1. **F-01, F-02** — make heavy rain mutate an emerged stand and make the population trigger + replant gate reachable (the loop cannot function without these).
2. **F-03, F-04** — make crust-intensity rain actually occur and make the wet-soil gates use dynamic water, so the wired mechanic fires.
3. **F-05, F-06** — expose the gate, rain, emergence, trafficability reason and replant trigger through tools/alerts so an agent can perceive and act on them.
4. **F-07, F-08** — turn replant economics into an actionable tool and make stand population reach harvest settlement with an auditable reconciliation.
5. **F-09** — rebalance economics, enforce a profitability floor, and publish a crust-response driver; verify a crust-aware agent beats a naive planter on seed 1 once runtime probes are available.
