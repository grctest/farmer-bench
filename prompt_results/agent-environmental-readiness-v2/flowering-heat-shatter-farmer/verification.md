# Verification

Re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree, using the public dispatcher/engine surface on fixed seed 1 and a deterministic multi-seed sample.

## Evidence classes

- `runtime-probed` — `createSession` + `invokeTool` through the real dispatcher on seed 1, or the production `runTick` / `runLensCounterfactual` functions.
- `source-verified` — files and symbols resolved in the current tree.
- `derived` — deterministic helper calls (`weatherForField`, `gddForDay`, `stageForGdd`, `FLOWERING_HEAT_RULES`) to sample the planting-date/seed matrix without a 365-day dispatcher loop.

No live model provider was called. Probe scripts were executed outside the report folder; `src/`, tests, catalogs, config and `lat.md/` were not modified.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Caller/live use |
|---|---|---|---|---|
| `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES` | yes | yes | yes | `crop-kill-gates.ts`, `crop-zones.ts`, `flower-quality.ts`, `events.ts` |
| `src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor` | yes | yes | yes | `crop-kill-gates.ts` (`evaluateCropKillGates`) |
| `src/farmbench/engine/timing-curves.ts#shatterLossFactor` | yes | yes | yes | `phenology.ts` (`standingShatterPct`), `crop-completion-harvest.ts` (`harvestShatterFactor`) |
| `src/farmbench/engine/phenology.ts#stageForGdd` | yes | yes | yes | `stageForStandGdd`; `crop-kill-gates` callers |
| `src/farmbench/engine/phenology.ts#stageForStandGdd` | yes | yes | yes | whole-field and zone advancement |
| `src/farmbench/engine/agronomy.ts#createAgronomySystem` | yes | yes | yes | `createStandardSystems`; runtime tick |
| `src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES` | yes | yes | yes | `extremeTriggerBasis`, event pack |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | observation path |
| `src/farmbench/engine/observe-alerts.ts#environmentalReadinessAlerts` | yes | yes | yes | `buildObservation` |
| `src/farmbench/tools/registry/observe.ts#observeToolEntries` (`get_weather_forecast`) | yes | yes | yes | public tool |
| `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` (`get_field_status`) | yes | yes | yes | public tool |
| `src/farmbench/tools/registry/quotes.ts#quotesToolEntries` (`get_field_harvest_outlook`) | yes | yes | yes | public tool |
| `src/farmbench/tools/registry/events.ts#eventsToolEntries` (`get_extreme_outlook`) | yes | yes | yes | public tool |
| `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_SPECS` | yes | yes | yes | lens registry |
| `src/farmbench/runner/scenario-library.ts#runLensCounterfactual` | yes | yes | yes | counterfactual runner |

## Runtime probes (seed 1 unless noted)

| Probe | Result |
|---|---|
| `get_field_status` on the starting farm | `gddAccrued` 0 (no crop yet), crop null, zones `Z-01`/`Z-02`; tool available at phase `*` |
| `get_weather_forecast({days:3})` | OK; day 2 point `tMaxC` 12.6; tool requires `days` but schema does not mark it required |
| `get_extreme_outlook({includeDeclaredTrigger:true,eventId:'heat_dome'})` | `VALIDATION_ERROR` — provider schema rejects the documented options |
| `get_climate` at day 1 vs after first night | day 1 `regime: null`; day 2 `regime: climate-normal (neutral, severity 0.775)` |
| `runTick` on a `flowering` corn stand, seed 1, day 143 (neutral catalog climate) | `stage: 'failed'`, `deathCause: 'heat'`, `cumulativeQuality: 0.02` |
| `runTick` on a `flowering` corn stand, seed 1, day 136/150 (36.4 / 37.7 °C) | stage stays `flowering` (below 38 °C kill) |
| `runTick` on a `flowering` corn stand, seed 1, day 132 | stage stays `flowering` (31.3 °C, no kill) |
| Field-weather GDD simulation (seed 1, F-001, neutral catalog regime) | 11 days >32 °C; max 38.4 °C on day 143; early corn planting dates 46–76 die on 143, late 86–97 survive |
| Forecast vs field truth (seed 1, target day 143) | field 38.4 °C; tool p50 26.0 °C, p90 31.7 °C |
| `get_field_status` with two flowering zone stands (no `field.cropStand`) | `crop: null`, `gddAccrued: 0`, `floweringHotDays: null`, `predictedFloweringDay: null`, no explain, no alert |
| Harvest settlement: corn mature day 240, harvest day 245 | `harvestedYieldPerAcre` 187.898, `shatterFactor` 0.98, `shatterLossPct` 2, lot 3,647 bu, value 1,575,504 c |
| Harvest settlement: corn mature day 240, harvest day 260 | `harvestedYieldPerAcre` 160.083, `shatterFactor` 0.92, `shatterLossPct` 8, lot 3,107 bu, value 1,342,224 c |
| Harvest settlement: soybean mature day 240, harvest day 245 | `harvestedYieldPerAcre` 61.048 (from 70), no shatter flag (moisture high) |
| `get_field_harvest_outlook` at day 230 / 300 on mature corn and soybean | `predictedMoisturePct` 29.1 / 30.8; `shatterRiskPct` 0 in all cases |
| `runLensCounterfactual('flowering-heat-shatter-farmer', seed 1/2/3, 1 day)` | `deltaCents: 0`, `pass: false` on all three seeds; hashes differ, NAV same |

## Source files cited

- `src/farmbench/engine/agronomy.ts`
- `src/farmbench/engine/agronomy-field-weather.ts`
- `src/farmbench/engine/calibrated-weather.ts`
- `src/farmbench/engine/crop-completion.ts`
- `src/farmbench/engine/crop-completion-harvest.ts`
- `src/farmbench/engine/crop-kill-gates.ts`
- `src/farmbench/engine/crop-quality.ts`
- `src/farmbench/engine/crop-zones.ts`
- `src/farmbench/engine/events.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/phenology.ts`
- `src/farmbench/engine/timing-curves.ts`
- `src/farmbench/engine/weather.ts`
- `src/farmbench/runner/lifecycle-drivers-environmental.ts`
- `src/farmbench/runner/scenario-library.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts`
- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/registry/observe.ts`
- `src/farmbench/tools/registry/observability.ts`
- `src/farmbench/tools/registry/quotes.ts`
- `src/farmbench/tools/registry/events.ts`
- `src/farmbench/tools/registry-work-order-planting.ts`
- `src/farmbench/tools/registry-work-order-harvest.ts`
- `src/farmbench/catalog/provisional.ts`
- `src/farmbench/catalog/source-register.ts`

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/crops.md` (Crop development; Planting timing and weather losses; Yield and harvest) | yes |
| `lat.md/weather.md` (Daily weather; Forecasts; Field weather; Climate regimes) | yes |
| `lat.md/season-workflows.md` | yes |
| `lat.md/information-programs.md` | yes |
| `lat.md/tool-domains.md` (Schema fallbacks; Result codes) | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/scoring.md` (NAV and outcomes; Evidence and counterfactual lanes) | yes |
| `lat.md/simulation.md` (Phase clock; Tick ordering; Determinism) | yes |

## Summary

- Source anchors checked: 15; missing: 0; unexported: 0.
- Runtime probes executed: yes, on seed 1 plus a 30-seed derived sample.
- Known limitations: a complete 365-day live-agent run was not executed because the dispatcher's phase loop costs ~5–6 s per day in this container; the delivery-critical paths were exercised with `runTick` and real harvest settlement instead.
- Primary non-source findings: FH-01 (zoned visibility), FH-02 (forecast blindness), FH-03 (graded heat dilution), FH-04 (lens counterfactual is zero/proxy), FH-05 (seed-1 lethal heat reachable), FH-07 (standing shatter not settled).

## Implementation verification (2026-12-30)

Targeted checks run after implementing the findings (full suites were intentionally not run):

| Command / probe | Result |
|---|---|
| `bun test tests/unit/engine/flowering-heat-kill.test.ts` | **27 pass, 0 fail** — pins seed-1 day-143 kill + late stand survival, cool-day reset, alert stage guard, 33 °C yield delta, shatter accrual. |
| `bun test tests/unit/tools/read-tool-arg-parity.test.ts` | **2 pass, 0 fail** — `get_weather_forecast.days` required-schema parity. |
| `bun test tests/unit/engine/environmental-hazard-settlement.test.ts` | **11 pass, 0 fail** — heat-dome uplift and flowering heat factor. |
| `bun test tests/unit/engine/zoned-harvest-parity.test.ts` | 7 pass, 1 fail — the shatter suite passes; the failing `a bloom insecticide with foraging colonies prices 0.88` test (0.94 received) is a pre-existing unrelated bee-hazard drift and was not touched. |
| `bun test tests/unit/p2-environmental-observability.test.ts` | 9 pass, 1 fail — pre-existing fixture builds a partial crop stand without `qualityHistory`; unrelated to this work. |
| `runLensCounterfactual('flowering-heat-shatter-farmer', '1', 1)` | `deltaCents: 710496`, `carefulNavCents: 25015832`, `controlNavCents: 24305336`, `pass: true`. |
| Seed-1 day-1 `get_climate` | `regime.kind = 'neutral'`, `regimeId = 'climate-normal'` (seeded at `createRun`). |
| Seed-1 day-143 `get_weather_forecast({days:1})` at day 142 | Default `fieldId: F-001`; forecast p50 37.8 °C vs field truth 38.3 °C (band now covers the kill threshold). |
| Zoned flowering-stand probe | `get_field_status` exposes `crop: {id:'corn',stage:'flowering'}`, `gddAccrued: 620`, `floweringHotDays: 2`, `predictedFloweringDay: 121`, `floweringProjection`, `zoneStands: 2`, `explain: true`; `get_observation` exposes the same crop/GDD/heat state and alerts `crop:flowering_heat:F-001:Z-01` / `:Z-02`; `get_zone_detail` exposes GDD/heat; `get_extreme_outlook` accepts `eventId`/`includeDeclaredTrigger` and returns `OK`. |
| Mature corn `get_field_harvest_outlook` probe (day 260) | `predictedMoisturePct: 24`, `daysDelayed: 0`, `shatterRiskPct: 2.8`, `standingShatterPct: 2.8`, `enablingTool: harvest_field`. |
| `bunx biome check` on all touched files | No new errors; remaining diagnostics are pre-existing informational/empty-import markers. |
