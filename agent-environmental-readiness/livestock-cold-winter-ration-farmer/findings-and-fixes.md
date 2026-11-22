# Findings and fixes — livestock cold-winter-ration farmer

Severity-ranked findings from a source-verified audit of the winter-ration operational loop. Every section-4 symbol was opened in source and its production callers traced across `src/` (test-only callers are called out explicitly); dispatcher entries, registry schemas, the Night livestock tick and the committed reference artifact were checked. The intended fixed-seed dispatcher/driver probe could not run because this environment injects `EIO reading ...` / `FileSystem.stat` / `Input/output error` on many `src/**` paths and on every available `bun` binary; no live model provider was used. Profit findings rest on `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | Wind-chill danger helpers are dead and dimensionally miscalibrated; live cold stress ignores wind. | 2, 5 |
| F-02 | **Critical** | `WINTER_BEDDING_MULTIPLIER` peak is computed but never consumed; live bedding is 0.5 kg/head/day for poultry only. | 4 |
| F-03 | **High** | `dailyMortality` / `reserveCoverageDaysForHerd` are dead; cold-driven mortality settles through inline math with no causes. | 6 |
| F-04 | **High** | `housing`, `housingId` and `shelterKind` are three disconnected seams; winter housing placement changes neither ration heating nor cold exposure. | 3 |
| F-05 | Medium-High | No cold, wind-chill, cover-day or frozen-water alert in `buildObservation`; warnings are pull-only. | 1, 6 |
| F-06 | Medium-High | `shelter` action undocumented in `manage_livestock`; `shelterKind` absent from the closed provider schema (`kind` alias only). | 3 |
| F-07 | Medium | `silageQuality` never supplied to `winterRationForHousing`; poor-silage demand and `silageQualityScore` inert. | 3 |
| F-08 | Medium | No `get_winter_ration`/bedding tool; feeding is caller-quantity driven and rejects fractional kilograms. | 2, 4 |
| F-09 | **Critical** | No fixed seed is profitable; no winter scenario/driver; scripted year ignores winter prep. | 7 |
| F-10 | Info (works) | Cold-uplift demand + inventory debit, frozen-water/heater mitigation, cold-wet shelter relief, forecast/climate/cover reads, capacity tools, 1460-tick clock, dual-basis scoring. | all |

---

## F-01 — Critical — wind-chill danger helpers are dead and miscalibrated

- **Evidence:** `coldStressIndex(tempC, windMps)` returns `Math.round(tempC - windMps)` (`src/farmbench/engine/livestock-depth.ts:247-250`) — a °C minus m/s expression with no physical wind-chill meaning. `stressIsDangerous(index, 'cold')` returns `index < 30` (`livestock-depth.ts:252-259`); with the mixed-unit index this flags almost every winter day as dangerous, while the heat branch `> 80` appears to assume a Fahrenheit heat index. Both are re-exported from `src/farmbench/engine/livestock.ts:604-618` and have **no production caller** in `src/`. The only other references are their definitions and the barrel.
- **Live path instead:** `thermalReserveForHerd` builds bands from `thermalBandsForDay` (`src/farmbench/engine/livestock-ration.ts:787-813`), which keys cold load solely off `tMinC <= -15 / <= -20`. `assessColdWetNewborn` (`livestock-ration.ts:930-985`, live via `livestock-husbandry.ts:289-325`) uses shelter/bedding/temperature/rain, never wind. `windMs` exists in `DailyWeather` (`src/farmbench/engine/weather.ts:24-41`) and forecast confidence (`weather.ts:55-68`, `src/farmbench/tools/registry/observe.ts:482`) but no livestock settlement reads it. [[lat.md/weather#Daily weather]]
- **Effect:** a calm −10 °C day and a 12 m/s −10 °C day impose identical cold load; the `windbreak` shelter's advertised "wind chill cut" (`livestock-ration.ts:857-863`) is a generic 0.6 multiplier. No dangerous-threshold warning exists before losses. [[lat.md/nutrient-herd-detail#Reserves and mortality]]
- **Fix:** replace the formula with a documented wind-chill index (NWS `13.12 + 0.6215*T - 11.37*v^0.16 + 0.3965*T*v^0.16`, `v` in km/h) or rename it `coldExposureIndex` and document the °C−m/s proxy; calibrate `stressIsDangerous` cold threshold to a published value (e.g. ≤ −12 °C) with calm/windy unit tests. Call it in `thermalReserveForHerd` (`livestock-tick.ts:156-168`) with `runWx.windMs`, fold the result into `thermalMortality`/`thermalHealthPenalty`, and make `shelterThermalRelief` cut the wind component. Emit a `COLD_STRESS_DANGER` notice with `requires: 'manage_livestock action=shelter'`.

## F-02 — Critical — winter bedding peak is dead data

- **Evidence:** `WINTER_BEDDING_MULTIPLIER = 1.5` (`src/farmbench/engine/grazing.ts:104-105`) is used only at `grazing.ts:465-466` to compute `WinterRation.beddingKgPerHeadDay` (`:397-398,471`). Caller trace for that field: **zero** consumers. `dailyBeddingKg(` has exactly one call site, `grazing.ts:466`. Both callers of `winterRationForHousing` ignore bedding: the nightly tick reads only `hayKgPerHeadDay + silageKgPerHeadDay` (`src/farmbench/engine/livestock-tick.ts:621-624`) and `dailyForageAllowanceKgPerHead` reads the same two (`src/farmbench/engine/livestock-nutrition.ts:45-46`).
- **Live bedding:** `createLivestockSystem` hardcodes `BEDDING_KG_PER_HEAD_DAY = 0.5` and filters to `layer`/`broiler` only (`src/farmbench/engine/livestock.ts:342-354`), consumes `straw-bedding` FIFO and posts `postBedding` (`:382-412`; helper `livestock-nutrition.ts:687-697`), with a `BEDDING_SHORT` notice (`:415-424`). Ruminants consume no bedding in any season. The note at `src/farmbench/engine/housing-grazing.ts:2-7` claiming `dailyBeddingKg` is wired to this tick is stale.
- **Effect:** buying extra bedding in winter changes no requirement; condition/cold-wet outcomes depend on a 7-day care timestamp (`livestock-husbandry.ts:301-303`), not kilograms. [[lat.md/livestock-systems#Nutrition and growth]]
- **Fix:** replace the constant in `livestock.ts:345-354` with per-herd `winterRationForHousing(...).beddingKgPerHeadDay * head / 4` for **all** housed species, keep the FIFO/payment path, and add a `WINTER_BEDDING_SHORT` notice. Make `beddingDry` check actual bedding inventory (`livestock-husbandry.ts:301-303`). Seeded test: 100 sheep on day 350 consume `ceil(100 * 0.75 / 4)` kg/tick.

## F-03 — High — documented mortality/cover helpers are dead

- **Evidence:** `dailyMortality` (`src/farmbench/engine/livestock-reserves.ts:188-263`, with its `thermal` branch at `:223-226` and `causes` at `:205-252`) has exactly one caller, `mortalityCheck` (`src/farmbench/engine/livestock.ts:141-150`), which `src/farmbench/engine/livestock-tick.ts:2-5` labels a superseded stub with no callers. `reserveCoverageDaysForHerd` (`livestock-reserves.ts:280-286`) has no callers. `reserveCoverageDays` (`:266-278`) is called only inside `reserveQualityReport` (`:326-340`), a read-only view.
- **Live settlement:** `updateLivestock` applies inline shortfall mortality `(1-feedSufficiency)*0.02 + (1-waterSufficiency)*0.035` and reduces head (`livestock.ts:205-237`), plus tick-supplied condition/disease/grazing/deficiency/neonatal/hazard terms (`livestock-tick.ts:721-819`). The math is real but the published helper — and its `causes` audit trail — is not the source of truth.
- **Effect:** no forward cover projection tied to the cold uplift, and no machine-readable cause for deaths; cold-specific mortality is only `0.03/365` at `tMinC <= -20` (`livestock-ration.ts:801-803`), effectively zero in a typical −8 °C winter.
- **Fix:** route `updateLivestock`'s mortality through `dailyMortality` with state-derived sufficiency/condition/thermal inputs and return `causes` on notices; call `reserveCoverageDaysForHerd` in the Night tick with the uplifted need and post `FEED_COVER_LOW` when cover < 2 days; feed the stage-5 wind-chill index into the thermal term; add a cold-vs-control NAV/head counterfactual. [[lat.md/nutrient-herd-detail#Reserves and mortality]]

## F-04 — High — housing/shelter seams do not compose

- **Evidence:** `moveHerd` writes only `herd.housingId` after capacity/fence checks (`src/farmbench/tools/registry/housing.ts:208-289`, write at `:283`; capacity gate `src/farmbench/engine/housing.ts#checkHousingCapacity:334-348`). The winter ration's `housing` argument is `herd.housing` (`'confined'|'range'`, set at purchase) via `livestock-tick.ts:330,617` — **not** `housingId`. Cold-wet/thermal relief reads `herd.shelterKind` (`livestock-ration.ts:747`, `livestock-husbandry.ts:292-312`), a third field written only by `manage_livestock action=shelter` (`registry-livestock-followups.ts:783-850`).
- **Effect:** moving stock into a barn satisfies the capacity tool but leaves unheated-water ration math and open-ground cold-wet exposure intact. A `range`-bought herd in a barn is still treated as unheated. The agent must combine three tools with no single reconciled view. [[lat.md/community-welfare#Housing and pasture]]
- **Fix:** in `moveHerd` (`tools/registry/housing.ts:208-289`) derive `herd.housing` and `herd.shelterKind` from the target facility `kind`, or add one `winterHousing` read that reconciles all three and feeds every consumer; keep the existing capacity/fence gates.

## F-05 — Medium-High — no cold/cover alert in observation

- **Evidence:** `HerdObservation` (`src/farmbench/engine/observe.ts:193-210`, built at `:708-748`) has no feed-days-cover, frozen-water, shelter, `tMinC` or `windMs` fields. The alert assembly (`:885-973`) has no weather/cold/cover source; `enterpriseAlerts` (`:1964-2053`) covers dairy/calving/attrition only. `buildObservation` has no weather view at all (no `weather`/`forecast` key). The useful strings `'water frozen'`/`'feed under one day'` exist only inside `reserveQualityReport.alerts` (`livestock-reserves.ts:323-331`) returned by explicit reads (`tools/registry/foundation.ts:180-189`, `tools/livestock/registry-livestock-depth.ts:151-176`). [[lat.md/tools#Observations]]
- **Effect:** a text-only agent polling `get_observation` is never warned before a freeze or an empty bunk; it must proactively call at least `get_weather_forecast`, `get_herd_status` and `manage_livestock action=reserves`.
- **Fix:** extend `HerdObservation` with the cold/cover fields and add a `coldAlerts()` source to `buildObservation` (`observe.ts:936-969`) with `requires`/`enablingTool` pointing at `manage_livestock action=feed`, `manage_water_ops action=heater`, `manage_livestock action=shelter` and `move_herd`.

## F-06 — Medium-High — shelter action undocumented and schema-absent

- **Evidence:** `manage_livestock`'s description (`src/farmbench/tools/livestock/livestock.ts:16-20`) lists 15 actions but omits `shelter`. The handler accepts `shelterKind || kind` (`registry-livestock-followups.ts:792`) and reaches `shelterFollowup` through the followup table (`:1061`, dispatcher `:50-64`, `manageLivestock` at `registry-livestock.ts:162-168`), but `shelterKind` is absent from both `TOOL_ARG_KEYS_BY_NAME['manage_livestock']` (`input-schema-fallbacks.json`) and `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:115-237`). Only `kind` survives (`V3_HANDLER_ARG_KEYS:75`, merged by `fallbackArgKeysFor` `:239-247`). [[lat.md/tool-domains#Schema fallbacks]]
- **Effect:** the priced shelter/windbreak mechanic that actually reaches settlement is invisible to tool discovery and only callable through an undocumented alias.
- **Fix:** add `shelter` to the description and `shelterKind` to `V3_HANDLER_ARG_KEYS`; regenerate `input-schema-fallbacks.json` and add a validation assertion that every handler-recognised `action` appears in its tool description.

## F-07 — Medium — silage quality never supplied

- **Evidence:** `winterRationForHousing` accepts `silageQuality?` and multiplies silage kilograms by `silageNeedAdjustment` (`grazing.ts:438,461-463`; helper `livestock-ration.ts:894-906`). Neither production caller passes it: `livestock-tick.ts:615-620` and `livestock-nutrition.ts:39-44` supply only four fields. `silageQualityScore` has no tick/tool caller (`src/farmbench/engine/housing-grazing.ts:158`, note `:2-7`).
- **Effect:** poor silage cannot raise winter demand; the documented "more kilograms for the same energy" adjustment is inert. [[lat.md/livestock-systems#Nutrition and growth]]
- **Fix:** derive quality from the active `silage` lot's storage/fermentation seam in `livestock-tick.ts:615-620` and assert in a seeded test that low-quality silage raises `feedNeedPerHead`.

## F-08 — Medium — no winter planning tool; fractional feed rejected

- **Evidence:** no `get_winter_ration`, `manage_bedding` or bedding-state tool exists in the registry (`src/farmbench/tools/registry.ts:109-186`) or fallback table (`input-schema-fallbacks.json`). `feedLivestock` requires an explicit positive **safe integer** `quantityKg` (`src/farmbench/tools/livestock/registry-livestock.ts:304-313`); the uplifted ration is per-head fractional (`grazing.ts:621-624`), so an agent must round manually. Tool schemas are generated fallbacks (`registry.ts:234-247`), and `tMinC` is not a generic key (`input-schema-fallbacks.ts:115-237`), though tools default it to seed-day weather.
- **Effect:** the agent cannot ask "what do I need this winter?" and cannot delegate the arithmetic to the tool.
- **Fix:** add a `get_winter_ration` read that returns the full `WinterRation` plus `enablingTool` hints, and a `derive: true` feed mode; accept bounded 2-decimal kilogram quantities.

## F-09 — Critical — no profitable fixed seed and no winter scenario

- **Evidence:** `docs/reference/scripted-year-baseline.json:14-45` records `profitCents` −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3, `profitable:false` on all three, one harvested lot. `README.md:3-8` and [[lat.md/validity-evidence#Baselines]] say realized yields and fixed household/rent costs still need calibration and no profitability floor is enforced. `src/farmbench/runner/scripted.ts:327-415` feeds a flat layer ration with no winter logic; `LifecycleDriverId` (`src/farmbench/runner/lifecycle-drivers.ts:33-48`) has no winter driver. [[lat.md/agent-readiness#Environmental-effect prompts]] notes the environmental prompt set is deliberately not yet run.
- **Effect:** no published arm shows that winter preparation beats naivety, and the score cannot reward it even after the mechanics are wired.
- **Fix:** add a `winter_ration` driver + counterfactual (winter-prepared vs naive vs deliberately-underfed cold) on seed 1; rebalance fixed costs/yield calibration and enforce a published profitability floor in `scripts/check-reference-year.ts` and the V-gates ([[lat.md/validity#Calibration and performance]]).

## F-10 — Info (verified working, no fix required)

- Cold-uplift demand and real inventory debit: `RUMINANT_COLD_UPLIFT`/`MONOGASTRIC_COLD_UPLIFT` (`grazing.ts:92-95`), `winterRationForHousing` (`:433-475`), `livestock-tick.ts:600-650`, `topUpWinterReserve` (`livestock-nutrition.ts:744-767`).
- Frozen-water suppression and mitigation: `waterFreezeFraction` (`livestock-reserves.ts:93-104`), tick `waterAvailability` (`livestock-tick.ts:711-713`), `manage_water_ops action=trough|heater` (`tools/registry/water-operations.ts:58-83`).
- Live cold-wet shelter relief: `assessColdWetNewborn` (`livestock-ration.ts:930-985`) via `herdDiscipline` (`livestock-husbandry.ts:289-325`, tick caller `livestock-tick.ts:353`); `shelterThermalRelief`/`mitigateThermalLoad` (`livestock-ration.ts:743-871`) and `THERMAL_SHELTERED` notice (`livestock-tick.ts:169-178`).
- Real reserve consumption, shortfall mortality and condition drift: `updateLivestock` (`livestock.ts:205-283`), `conditionDrift` (`livestock-reserves.ts:130-182`).
- Orientation reads: `get_weather_forecast` (`tools/registry/observe.ts:412-495`), `get_climate` (`tools/registry/advanced-systems.ts:1617`), `get_herd_status` reserves (`tools/registry/foundation.ts:150-249`), `manage_livestock action=reserves` (`registry-livestock-depth.ts:151-176`), housing headroom (`observe.ts:813-857`).
- Housing capacity/fence gates and shelter fees settle real state (`tools/registry/housing.ts:208-289`; `registry-livestock-followups.ts:783-850`); dry-run preview covers the livestock domain (`tools/registry.ts:191-202`).
- 1460-tick four-phase clock (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`) and deterministic dual-basis scoring (`src/farmbench/engine/scoring.ts#scoreFarmRun`).

## Recommended fix order

1. **F-01, F-02** — make wind-chill danger and winter bedding real: unit-correct danger index wired into the Night tick, and the 1.5× bedding peak driving actual consumption. Without these the persona's two signature mechanics remain cosmetic.
2. **F-04, F-06** — unify the three housing seams and expose the shelter action in description + schema, so one explicit move/action changes ration heating and cold exposure together.
3. **F-03, F-07** — make the documented mortality/cover and silage-quality helpers the live source of truth (or delete and re-point the docs), so losses are auditable and poor forage matters.
4. **F-05, F-08** — surface cold, cover and wind-chill through `buildObservation` alerts and add a `get_winter_ration` read/derive feed path so an agent can perceive and plan the response before Night settlement.
5. **F-09** — add a winter driver and counterfactual, rebalance economics and enforce a profitability floor; verify with `createSession` + `invokeTool` on `--seed 1` once runtime probes are available (this environment blocks them with injected EIO errors).
