# Findings and fixes — soil-texture water physics farmer

Severity-ranked findings from a source-verified audit of the texture-driven water operational loop. Every section-4 symbol was opened in source and its callers traced across `src/` with a retrying caller-tracer (the environment injects EIO faults that break naive recursive search). The intended fixed-seed dispatcher/driver probe could not run because those faults also block `bun src/farmbench/cli.ts --help` (`EIO reading .../src/farmbench/cli.ts`); no live model provider was used. Profit findings rest on the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | Texture-limited infiltration and hydraulic conductivity are dead code; live infiltration is a flat 50 mm cap for all textures. | 2 |
| F-02 | **Critical** | Rain is divided by four phases, so the 50 mm cap never binds and texture-driven runoff never occurs. | 2 |
| F-03 | **High** | `soil.saturation` is a static texture constant, so waterlogging, drown-out and wet-compaction gates can never fire. | 2–3 |
| F-04 | **High** | No texture-derived water properties, stress or irrigation need in any observation; soil class is a different axis from texture. | 1, 4 |
| F-05 | **High** | Standard opening has one hardcoded loam field; seed variations never change texture; the land texture proxy has only three values. | 1, 3, 5 |
| F-06 | Medium-High | `irrigate_field` provider schema omits the depth argument (`mm`/`depthMm`), though dispatch accepts it. | 4 |
| F-07 | Medium | `soilClassYieldMultiplier` settles real yield but is parcel-class/provisional, not texture-derived. | 3, 5 |
| F-08 | Medium | `soilTrafficabilityReason` has no production caller; the agent sees only a boolean. | 1, 4 |
| F-09 | Low-Medium | `fieldCapacityMmForTexture` / `wiltingPointMmForTexture` / `drainageRateMmPerHour` are dead names although their table values are live. | 1–2 |
| F-10 | **Critical** | No fixed seed is profitable; no texture counterfactual driver/scenario proves the physics can move the score. | 5 |
| F-11 | Info (works) | Texture storage, water holding → stress → yield, trafficability, irrigation work orders/rights/settlement, soil-class settlement, 1460-tick clock, dual-basis scoring. | all |

---

## F-01 — Critical — texture-limited infiltration is dead code

- **Evidence:** `infiltrationCapacityMm` (`src/farmbench/engine/soil.ts:280-285`) and `hydraulicConductivityMmPerHour` (`:261-277`) have no callers outside `soil.ts`: the only references are their definitions, `infiltrationCapacityMm`'s internal call to the conductivity helper (`:284`), and the aliases `hydraulicConductivity`/`infiltrationCapacity` (`:333-335`). No engine tool, work-order handler or simulation system imports them. The live flux instead uses `const infiltrated = Math.min(update.precipMm, 50)` and `runoff = update.precipMm - infiltrated` (`soil.ts:350-351`), one constant for all six textures, and a drainage term with no texture coefficient (`:356-358`). `drainageRateMmPerHour` (`:288-297`) is likewise uncalled.
- **Effect:** rain enters sand and clay identically. The persona's stated edge — texture-limited infiltration and excess runoff — is inert, even though [[lat.md/crops#Soil]] documents the helpers as live.
- **Fix:** extend `SoilUpdate` with a `hours` duration; in `updateSoilWithFlux` (`soil.ts:345-358`) compute `infiltrated = Math.min(update.precipMm, infiltrationCapacityMm(soil.texture, soil.organicMatterPct) * hours)` and `runoff = precipMm - infiltrated`; use `drainageRateMmPerHour(soil.texture)` (or a texture-seeded `effectiveDrainageCoefficientMmPerDay`) for drainage. Add a seeded integration test: same storm on sand vs clay yields different `infiltrationMm`/`runoffMm` and different `waterMm`.

## F-02 — Critical — rain division makes the cap unreachable

- **Evidence:** agronomy passes `precipMm: drought ? 0 : localWeather.precipMm / 4` per phase (`agronomy.ts:694-696`; same daily-average divisor at `:708`). `dailyWeather` computes `precipMm = (normal.precip / daysInMonth) * rainIntensity` with `rainIntensity = 4*(0.6+0.4*u2)/1.28` when wet (`weather.ts:92,121-126`, normals `:72-89`): maxima ≈8.3 mm (Apr), 10.6 mm (May), 12.0 mm (Jun), ~17.4 mm under the ×1.45 wet regime (`:624-628`). Per phase that is ≤~4 mm — an order of magnitude below the 50 mm cap. The calibrated Gamma generator `gammaPrecipMm`/`PRECIPITATION_GAMMA` is not on the live rain path.
- **Effect:** `runoffMm` is effectively always 0. Even after F-01, a per-phase mm rate for sand (~240 mm/h) would not saturate; infiltration needs a duration basis.
- **Fix:** pass the intended time step explicitly with precipitation (daily amount + `hours`, or per-phase amount + matching duration) rather than an unexplained `/4`; keep any daily-average divisor only in the nutrient-runoff call (`agronomy.ts:704-712`). Assert a fixed seed produces at least one nonzero `-runoff` event on coarse soil during the planting window.

## F-03 — High — static saturation freezes waterlogging and drown gates

- **Evidence:** `SOIL_NITROGEN_BASELINES` pins `saturation` at 0.415–0.51 per texture (`soil.ts:89-132`), `createSoil` copies it once (`:198`), and a source-wide write scan shows every `saturation:` assignment in `src/` copies that constant — `updateSoilWithFlux` (`:345-430`) never recomputes it. Gates: `waterloggingStressFactor(clamp(soil.saturation))` in `physicalQuality` (`agronomy.ts:975-982`), drown kill `soil.saturation >= 0.99` (`:1058`), `tooWet = saturation > 0.85` for rolling (`crop-operations.ts:1134`), `downForceEstablishmentFactor` wet branches (`crop-interventions.ts:87-94`), and `compactionUplift`'s `wet` branch (`soil-grading.ts:97-115`). `waterloggingStressFactor` returns 1 for values ≤0.85 (`yield.ts:82-92`).
- **Effect:** all those branches are permanently neutral; heavy rain cannot waterlog or drown a stand in any texture. [[lat.md/land-water#Drainage]] overstates the live mechanic.
- **Fix:** compute dynamic water-filled pore space `waterMm / (saturation * 1000)` (the fraction already used by `isTrafficable`, `soil.ts:448-456`) and feed it to every gate above; add a regression that a heavy-rain sequence flips `tooWet` and applies the roll debit, and that a sustained flood can trigger the drown kill.

## F-04 — High — no derived water properties or stress in observations

- **Evidence:** `FieldObservation` (`engine/observe.ts:173-190`) and `buildObservation` (`:667-704`) expose `soilWaterMm`, `soilTemperatureC`, `trafficable`, GDD and stage — no texture, `fieldCapacityMm`, `wiltingPointMm`, `availableWaterMm`, `waterStress` or irrigation need. A tool-wide search finds no tool returning those values. `get_fields` shows `soil.texture` and raw `waterMm` only (`tools/registry/observe.ts:278-327,309`); `get_soil_report` shows the parcel `soilClass`, its multiplier and a low-confidence texture-derived class estimate (`:932-945`) but no water numbers. [[lat.md/tools#Observations]]
- **Effect:** an agent cannot tell when a texture is approaching wilting point until yield quality has already been debited; it cannot distinguish class grading from soil physics.
- **Fix:** add the derived fields plus `daysToWiltingPoint` and a `waterStressAlert` to `FieldObservation`/`buildObservation`, populated from `soil.ts#waterStress` and the texture tables; include `enablingTool: 'schedule_irrigation'` / `'irrigate_field'`. Have `get_soil_report` separate parcel-class yield ceiling from texture water properties.

## F-05 — High — no texture variation in a fixed seed

- **Evidence:** `buildStartingState` creates exactly one `FieldState`, `F-001`, with `soil: createSoil('loam')` and `soilClass: lease.soil_class` (`B`) (`scenario.ts:364-390`; `catalog/data/parcels.json:8-16`); realism adds one zone over that same field (`:377-390`). `applyOpeningVariation` perturbs water, N and machine condition only (`state/opening-scenarios.ts:83-115`). Texture changes only via leasing/buying land through the duplicated proxy `A*→silt_loam`, `C*→clay_loam`, else `loam` (`tools/registry/leases.ts:45-50`, `tools/registry/land-auctions.ts:38-45`); sand and clay are unreachable.
- **Effect:** the persona cannot "read each field's texture" as a strategy variable until it buys land, and even then only three of six declared textures exist. [[lat.md/state-model#Opening scenarios]]
- **Fix:** seed the canonical opening with at least two fields of contrasting texture (or add a documented, catalog-backed opening-texture setting); consolidate `soilTextureForClass` into one engine helper that maps all six textures from a real parcel property, and update [[lat.md/architecture#Rulesets and comparability]] with the comparability impact.

## F-06 — Medium-High — `irrigate_field` provider schema omits depth

- **Evidence:** `irrigate_field` has no hand-written `inputSchema` (`tools/registry/field-work.ts:194-239`), so its provider view comes from `fallbackInputSchema` (`registry.ts:234-247,370-403`) using `fallbackArgKeysFor` (`input-schema-fallbacks.ts:240-247`). Neither `tools/input-schema-fallbacks.json`'s per-tool keys nor `COMMON_TOOL_ARG_KEYS` (`:115-237`) include `mm`, `depthMm` or `depth_mm`; those appear only in `TOOL_ARG_ALIASES` (`registry.ts:269-272`). Dispatch validates with an open per-domain schema (`registry.ts:294-303,384-390`) before normalizing (`dispatcher.ts:1161,1308`), so text callers that guess `mm` work while native schema-conformant callers cannot express depth.
- **Effect:** a documented core action is not discoverable through the advertised schema; [[lat.md/tool-domains#Schema fallbacks]] claims high-traffic handler surfaces are covered, but this one is not.
- **Fix:** add the depth keys to `TOOL_ARG_KEYS_BY_NAME.irrigate_field` in `tools/input-schema-fallbacks.json` (or hand-write the schema in `field-work.ts:194`), add a `REQUIRED_TOOL_ARGS.irrigate_field` any-of entry (`registry.ts:250-292`), and add a dispatcher test issuing a schema-only `irrigate_field` call with `mm` that reaches settlement.

## F-07 — Medium — soil-class ceiling is live but not a texture effect

- **Evidence:** `soilClassYieldMultiplier` (`soil-grading.ts:79-84`) reads the catalog table `SOIL_CLASS_YIELD_MULT` (`:61-62`, B = 0.85 in `catalog/data/realism/grading.json`) and is applied at planting completion (`crop-completion.ts:485,574,642,719`) into `yieldPotential` (`yield.ts:12-20`). The value comes from `field.soilClass` (the parcel grading), while `field.soil.texture` is an independent field; the status tool reports both separately (`tools/registry/observe.ts:932-945`). The table is labelled provisional / `external-review-pending` (`soil-grading.ts:64-75`). [[lat.md/enterprise-economics#Varieties and soil grading]]
- **Effect:** a real 15% ceiling drag exists on the starting field, but it is not caused by texture and cannot be used as evidence that the texture tech tree works.
- **Fix:** keep the settlement path but document the axis distinction in [[lat.md/crops#Soil]] and [[lat.md/enterprise-economics#Varieties and soil grading]]; wire the catalog table through `scripts/calibration-report.ts` with a source-registered value before treating it as calibrated.

## F-08 — Medium — trafficability reason is dead

- **Evidence:** `soilTrafficabilityReason` (`soil.ts:322-326`) and its alias `trafficabilityReason` (`:342`) have no production callers; `get_fields` exposes only the boolean from `isTrafficable` (`tools/registry/observe.ts:278-327`, `agronomy.ts:789-802,859`).
- **Effect:** an agent blocked from fieldwork cannot tell whether the cause is cold or saturated soil, and gets no enabling action.
- **Fix:** call the helper in the `get_fields` projection and include its result in any trafficability work-order rejection with `enablingTool: 'schedule_irrigation'` or a drainage/tiling tool as appropriate.

## F-09 — Low-Medium — dead helper names for live table values

- **Evidence:** `fieldCapacityMmForTexture` / `wiltingPointMmForTexture` (`soil.ts:251-258`) are only called by `organicMatterWaterRetentionBonusMm` (`:300-311`); `createSoil` reads `CAPACITY`/`WILTING` directly (`:178-179`). `drainageRateMmPerHour` (`:288-297`) has no callers. The values themselves are live via `SoilState` and `waterStress`/`isTrafficable`.
- **Effect:** documentation and the public API point at helpers that are not the live path; this is drift, not a broken water-holding mechanic. Do not "fix" it by removing the water model.
- **Fix:** make `createSoil` call the named helpers (one-line change, `:178-179`) or update [[lat.md/crops#Soil]] to name `CAPACITY`/`WILTING` as canonical, and either wire or retire `drainageRateMmPerHour` as part of F-01.

## F-10 — Critical — no profitable seed and no texture counterfactual

- **Evidence:** `docs/reference/scripted-year-baseline.json` seeds 1/2/3 profitCents −5,634,594 / −5,100,325 / −4,928,778, all `profitable:false`, one harvested lot. `README.md:3-7,48` and [[lat.md/validity-evidence#Baselines]] note no profitability floor. `LIFECYCLE_DRIVERS`/`SCENARIOS` ([[lat.md/runner-scripts#Lifecycle drivers]]) have no texture-response arm; `VALIDITY` calibration bands ([[lat.md/validity#Calibration and performance]]) do not include a texture band.
- **Effect:** even a perfectly executed texture strategy cannot be shown to pay, so the benchmark cannot distinguish it from a naive planter.
- **Fix:** after F-01–F-05, add a `texture_response` driver with paired coarse/fine fields and a published NAV band where the texture-aware arm wins on seed 1; add a texture-only counterfactual test; rebalance fixed draw/rent/yields and enforce a profitability floor in `scripts/check-reference-year.ts` plus the V-gates; regenerate the reference artifact only via reviewed `bun run reference:year`.

## F-11 — Info (verified working, no fix required)

- Texture-derived field capacity/wilting point stored and invariant-checked (`soil.ts:145-161,177-203,233-248`).
- `waterStress` → `etWaterQualityFactor` → daily/cumulative quality → harvest yield (`soil.ts:438-445`; `agronomy.ts:98-124,1124-1146`; `phenology.ts:302-327,341-348`; `crop-completion.ts:786-789`; `yield.ts:23-28`).
- Texture-specific trafficability and its live write-back (`soil.ts:448-456`; `agronomy.ts:789-802,859`).
- `get_fields` texture/water/temperature read and `get_soil_report` soil-class/ceiling read (`tools/registry/observe.ts:278-327,758,932-945`).
- Irrigation work-order creation, failed-asset and water-right/well feasibility, binding/queueing, energy billing and `waterMm` settlement capped at texture field capacity (`field-work.ts:194-239`; `water-rights.ts:68-76,137-173,298-359,880-950`; `registry-work-orders.ts:1268-1288`; `crop-completion.ts:1248-1249`).
- Sensor irrigation advice and night irrigation timer (`crop-animal-expansion.ts:228-267`; `sensor-irrigation.ts:64-93`; `automation.ts:89-99,189`).
- Soil-class yield multiplier settlement (`crop-completion.ts:485,574,642,719`; `yield.ts:12-20`).
- 1460-tick four-phase clock and dual-basis scoring (`clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`, `scoring.ts#scoreFarmRun`). [[lat.md/simulation#Phase clock]] [[lat.md/scoring#NAV and outcomes]]

## Recommended fix order

1. **F-01, F-02** — replace the flat infiltration cap with a texture- and duration-based limit and fix the rain time step; without this the persona has no mechanic. Add the coarse-vs-fine storm test here.
2. **F-03** — make saturation dynamic so waterlogging/drown/wet-compaction gates actually fire; verify heavy rain flips them.
3. **F-05** — give a fixed seed contrasting textures; otherwise steps 1–2 cannot be observed inside one run.
4. **F-04, F-06, F-08** — expose texture-derived properties, stress, trafficability reason and the irrigation depth argument so an agent can perceive and execute the decision; add schema-conformant dispatcher tests.
5. **F-07, F-09** — reconcile soil-class vs texture semantics and dead helper names; update [[lat.md/crops#Soil]] and [[lat.md/enterprise-economics#Varieties and soil grading]] to match code.
6. **F-10** — add the texture counterfactual driver/band, rebalance economics, enforce a profitability floor, and publish a texture-response reference result.
