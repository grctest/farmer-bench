# Findings and fixes

Re-derived on 2026-12-28 from the current tree for `prompts/environmental-prompts/22-livestock-heat-load-farmer.md`. Evidence classes: `source-verified` (code/doc read) and `runtime-probed` (seed-1 engine/dispatcher probes). No files under `src/`, `tests/`, catalogs, config or `lat.md/` were modified.

Severity ranking: **High** = wrong economics or wrong verification evidence; **Medium** = agent-visible dysfunction or materially inconsistent model; **Low** = hygiene/UX/cleanup.

## Summary

| ID | Severity | Finding | Primary authority |
|---|---|---|---|
| F1 | High | Unmanaged layer flocks double-pay the heat-intake penalty (`0.49x` at 41 °C) | `src/farmbench/engine/livestock-tick.ts:869-924` |
| F2 | High | `livestock-heat-load-farmer` counterfactual is a 1-day health/value patch, not heat mitigation | `src/farmbench/runner/lifecycle-drivers-environmental.ts:911-914` |
| F3 | Medium | Timed-AI Night path drops relative humidity from the fertility THI | `src/farmbench/engine/advanced-reproduction.ts:300-304` |
| F4 | Medium | Shelter intake relief not graded; windbreak = field shelter = barn | `src/farmbench/engine/livestock-ration.ts:1023-1061` |
| F5 | Medium | Heat warnings are species-gated, noisy and misreport the trigger | `src/farmbench/engine/observe-alerts.ts:2018-2075`, `:3519-3578` |
| F6 | Medium | Rations/water requirements ignore heat; no current intake factor surfaced | `src/farmbench/engine/livestock-ration.ts:195`, `:1547` |
| F7 | Medium | Observation/status exposure holes (`shelterKind` unset, airflow, schema case) | `src/farmbench/engine/observe.ts:6251`, `foundation.ts:621` |
| F8 | Medium | `HERD_ATTRITION` heat loss names the predation tool as the remedy | `src/farmbench/engine/livestock-tick.ts:952-965` |
| F9 | Low | Duplicate/unused mitigation helpers and THI constants | `livestock-ration.ts:867-878`, `livestock-depth.ts:255` |
| F10 | Low | Cooling is a permanent one-time `$4,000` switch with no operating cost | `registry-livestock-husbandry.ts:1211-1335` |
| F11 | Low | "Realized loss" in `HERD_ATTRITION` is an estimate, not a ledger posting | `src/farmbench/engine/livestock-tick.ts:895-965` |

## F1 — High: unmanaged layers pay the heat-intake penalty twice

- **Evidence (`source-verified`).** `livestock-tick.ts:869-875` sets `baselineHeatFactor = heatIntakeFactor(runWx.tMaxC)` for `speciesId === 'layer' && !herdUnderManagement(herd)`. `herdDiscipline`'s unmanaged early return (`livestock-husbandry.ts:260-270`) already returns `yieldMultiplier = heatFactor`. `livestock-tick.ts:915-924` then computes `effectiveYieldMultiplier = (discipline.yieldMultiplier / thermalFactor) * baselineHeatFactor * parasite.intakeFactor * thermalFactor`, and `discipline.yieldMultiplier / thermalFactor` cancels the first factor, leaving `baselineHeatFactor * thermalFactor` — two heat factors.
- **Evidence (`runtime-probed`).** At seed 1, day 143, tMax 41 °C, `heatIntakeFactor = 0.70`. A managed layer (`feedLot: {components:['layer-ration']}`) produced `35.7` units in one Night tick; an otherwise identical unmanaged layer produced `24.99` (ratio `0.70`), i.e. `0.49x` of thermoneutral. The default opening herd `H-001` is an unmanaged layer flock.
- **Impact.** The default farm silently over-penalises heat, and feeding the flock a ration removes half the penalty — an unintuitive incentive that distorts profit.
- **Fix.** In `src/farmbench/engine/livestock-tick.ts`, delete `baselineHeatFactor` (lines 869-875) and remove its factor from `effectiveYieldMultiplier` (line 920). The tick already applies `thermalFactor` to every herd (managed and unmanaged) through `baseYieldMultiplier = discipline.yieldMultiplier / thermalFactor` and the re-multiply. Add a regression test at `tMaxC = 38` comparing managed and unmanaged layers and asserting both land on `heatIntakeFactor` once (not squared).

## F2 — High: the heat-load evidence lane is a proxy, not a heat counterfactual

- **Evidence (`source-verified`).** `COUNTERFACTUAL_SPECS` declares `herdLens('livestock-heat-load-farmer', 'herd health + value', HEALTHY, WEAK, ['cooled', 'heat-stressed'])` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:911-914`). `HEALTHY = {healthPct: 100, valueCents: 600000, feedReserveValueCents: 40000}` and `WEAK = {healthPct: 45, valueCents: 200000, feedReserveValueCents: 5000}` (`:767-776`). `lensSpec` sets no `horizonDays`; `runLensCounterfactual` runs `spec.horizonDays ?? 1` day (`src/farmbench/runner/scenario-library.ts:896-903`) and the transform never touches `shelterKind`, `ventilationAirflowHours`, tMax or weather. `thermal-index-early-warning-farmer` has the same pattern (`:1094-1098`).
- **Impact.** The committed environmental evidence does not prove that heat mitigation (shelter/cooling) changes NAV; it proves only that a healthy, valuable herd beats a weak one for one day. The prompt's "profit" question is therefore not verified by the official lane even though the engine mechanics are live.
- **Fix.** Change the spec transform to a real treatment (e.g. `herdTransform` setting `{ shelterKind: 'barn', ventilationAirflowHours: 16 }` vs `{ shelterKind: 'open', ventilationAirflowHours: 0 }`) and set `horizonDays` to at least the hot season (≥30; ideally 365). Use `seed 1` or the published counterfactual seed and keep `metric: 'nav'`. If a leaf patch is required, add a dedicated `heat` transform rather than reusing `HEALTHY`/`WEAK`.

## F3 — Medium: timed-AI Night path ignores humidity in the fertility THI

- **Evidence (`source-verified`).** `heatFertilityFactor` uses THI (temperature + humidity). The direct `breed` tool passes `tMaxC` and `rhPct` into `conceptionProbability` (`registry-livestock-husbandry.ts:448-465`, `:545-550`), but `advanceReproductionNight` passes only `tMaxC: aiWx.tMaxC` to `syncProtocolConception` (`advanced-reproduction.ts:300-304`), and `syncProtocolConception`'s input type has no `rhPct` (`livestock-genetics.ts:879-916`). `conceptionProbability` then falls back to `HEAT_REFERENCE_HUMIDITY_PCT = 50`.
- **Evidence (`runtime-probed`).** At 35 °C / 85% RH: `heatFertilityFactor = 0.50`; `conceptionProbability` with RH = `0.340`; with tMax only = `0.430`. At 32 °C / 85% RH: `0.386` vs `0.522`.
- **Impact.** Timed AI is systematically too optimistic in humid heat; the two reproduction paths give different answers for the same herd and weather.
- **Fix.** Add `rhPct?: number` to `syncProtocolConception` (`livestock-genetics.ts:879`) and forward it to `conceptionProbability`. In `advanced-reproduction.ts:300-304`, pass `rhPct: aiWx.relativeHumidityPct`. Add a test asserting parity between the breed tool and `advanceReproductionNight` on a humid day. Optionally publish the expected conception for pending protocols in `get_advanced_reproduction_status` (`tools/registry/advanced-reproduction.ts:91-148`).

## F4 — Medium: intake relief is not graded by shelter type

- **Evidence (`source-verified`).** `heatFactorForHerd` (`livestock-ration.ts:1023-1061`) calls `shelterThermalRelief`, then uses only `relief.applied` and a species-level `heatRecoveryShareFor`. `shelterThermalRelief` returns distinct `heatFactor`s (`barn 0.5`, `shelter 0.6`, `windbreak 0.8`), which are used by `mitigateThermalLoad` but not by the intake calculation.
- **Evidence (`runtime-probed`).** At 38 °C / 60% RH, layer intake factors are `windbreak 0.795`, `shelter 0.795`, `barn 0.795`; dairy `0.843` for all three. The `$8,000` windbreak equals the `$60,000` barn for intake relief.
- **Impact.** The shelter ladder is only half-realised; the cheapest structure is over-rewarded on intake, and the barn's extra cost is justified only by health/mortality.
- **Fix.** In `heatFactorForHerd`, grade the recovery share by the structure's own heat factor, e.g. `const gradedShare = share * (1 - relief.heatFactor) / 0.5; const factor = 1 - (1 - levered) * (1 - gradedShare);` (barn gets the full species share, field shelter 80%, windbreak 40%). Add tests pinning the hierarchy for each species.

## F5 — Medium: heat warnings are species-gated, noisy and misreport their trigger

- **Evidence (`source-verified`).** `observe-alerts.ts` creates forward heat windows only for layers (`:2018`), feedlots (`:2045`) and broilers (`:3519`). Dairy, beef cow-calf, sheep and swine have none. The layer alert uses `hotDayC = Math.max(todayWeather?.tMaxC, forecastMaxC)` and always prints the forecast value in the message (`:2036-2042`).
- **Evidence (`runtime-probed`, seed 1).** Day 95: today 31.4 °C, tomorrow 38.4 °C, noisy forecast 28.7 °C → no alert. Day 158: today 30.2 °C, tomorrow 38.5 °C → no alert. Day 142: today 32.8 °C, forecast 30.6 °C → alert fires, but the message reads "forecast tMax 30.6C (32C intake threshold)" — the number is below the stated threshold.
- **Impact.** Pre-heat warnings that are meant to enable shelter preparation can be absent on the worst days, and they cover only a subset of species.
- **Fix.** In `observe-alerts.ts`: add a generic heat-window loop for all livestock (or add the four missing species), use a 2–3 day forecast horizon, trigger on `Math.max(today, forecast)` but report both values and the target day, and include `enablingTool: 'manage_livestock action=shelter'`. For breeding herds, include a `fertilityHeatRisk` alert at the 27 °C onset.

## F6 — Medium: rations and water sizing ignore heat; current intake factor is not surfaced

- **Evidence (`source-verified`).** `evaluateRation` (`livestock-ration.ts:195-280`) and `herdRationStatus` (`:1547-1580`) take no weather, heat factor or water-need adjustment. `heatIntakeFactor` is only called from `heatFactorForHerd` and the unmanaged-layer line; no ration/water routine reads it. `get_herd_status`'s `herdRationStatus` reports full `feedDaysRemaining`/`waterDaysRemaining` regardless of heat.
- **Evidence (`runtime-probed`).** `get_herd_status` and `get_observation` on hot days expose `thi`/`heatDanger` but no `heatIntakeFactor` or `thermalFactor`.
- **Impact.** The agent is told "intake down to 0.7x" but cannot adjust the ration; the ration card and water budget disagree with the biological rule.
- **Fix.** Surface `heatIntakeFactor` in `herdClimateProjection` and `herdRationStatus`. If intended, pass the factor into `herdRationStatus` (or add a `heatAdjustedFeedKg`/`heatAdjustedWaterL`) so the agent can respond; otherwise state explicitly in the observation that heat reduces output only.

## F7 — Medium: observation/status exposure holes

- **Evidence (`source-verified`).** `observe.ts:6251` spreads `shelterKind` only when defined; `foundation.ts:621` (herd status `thermal`) defaults `shelterKind ?? 'open'` but omits `ventilationAirflowHours` even though `observe-views.ts:6409` includes it. The provider schema for `manage_livestock` exposes `shelter_kind`/`herd_id` but not `shelterKind`/`herdId` (probe confirmed), while the tool description uses camelCase (`tools/livestock/livestock.ts:136`).
- **Impact.** An agent checking a single herd cannot see its ventilation setting; `observation` and `status` disagree on the meaning of an absent `shelterKind`; a schema-driven provider may not accept the description's argument spelling.
- **Fix.** Normalize `shelterKind ?? 'open'` in the observation; add `ventilationAirflowHours: herd.ventilationAirflowHours ?? 0` to `get_herd_status`'s `thermal` block; add camelCase aliases to `TOOL_ARG_KEYS_BY_NAME`/`COMMON_TOOL_ARG_KEYS` for `manage_livestock` (or fix the description).

## F8 — Medium: `HERD_ATTRITION` heat loss points at the wrong enabling tool

- **Evidence (`source-verified`).** `livestock-tick.ts:952-965` always sets `enablingTool: 'manage_predation action=install controlId=electric_fence'` on `HERD_ATTRITION`, even when the message reports `heat 12000`, `predation 0`, `parasites 0`. `runtime-observed` on day 96 at seed 1.
- **Impact.** An agent following the notice goes to buy a predator fence instead of shade/ventilation for the heat loss.
- **Fix.** Choose the enabling tool from the dominant term: `heat > 0 && heat >= predation && heat >= parasites` → `'manage_livestock action=shelter'` (and mention `action=microclimate airflowHours=16` in the message); otherwise keep predation/drench. Add a test for the heat-dominant case.

## F9 — Low: duplicate/unused mitigation helpers and THI constants

- **Evidence (`source-verified`).** `thermalLoadMultiplier` (`livestock-ration.ts:867`) is not called; the tick reimplements the same clamp inline (`livestock-tick.ts:929-932`). `certifiedMitigationFactor` (`:876`) has no caller. `HEAT_BANDS.heatDangerThi` (`:839`) and `HEAT_DANGER_THI` (`livestock-depth.ts:255`) are duplicate `80` constants, and `heatStressDanger` derives from 32 °C instead.
- **Fix.** Call `thermalLoadMultiplier(thermalFactor)` in the tick; delete or wire `certifiedMitigationFactor`; make `HEAT_DANGER_THI` re-export `HEAT_BANDS.heatDangerThi` (or remove the literal); keep one THI onset authority.

## F10 — Low: cooling has no ongoing cost or capacity

- **Evidence (`source-verified`).** `microclimateLivestock` (`registry-livestock-husbandry.ts:1211-1335`) charges `4,000` cents only when `airflowHours` changes and persists `ventilationAirflowHours` forever. There are no fan capacities, power dependency, or daily charges. The `shelter` action is likewise a one-time per-herd purchase (`registry-livestock-followups.ts:1023-1055`).
- **Impact.** After the first purchase there is no continuing decision; a `$4,000` fan becomes a permanent heat-immunity switch.
- **Fix.** Price ventilation per day or per season, tie it to power availability (like the cooler failure), or add an evaporative-cooling structure with capacity and operating cost. At minimum, surface the persisted value in `get_herd_status`.

## F11 — Low: "realized loss" in `HERD_ATTRITION` is not a booked cash loss

- **Evidence (`source-verified`).** `heatLossCents`/`predationLossCents`/`parasiteLossCents` are persisted as `realizedLossCents` on the herd (`livestock-tick.ts:895-911`, `:1805`) and printed in the notice; no ledger entry is posted for that amount. The real settlement is head loss, value write-down, health/condition and yield.
- **Impact.** An agent may treat the notice as a cash debit that it must reconcile in `get_finance`.
- **Fix.** Rename the notice/field to `estimatedLossCents` (keeping the field for backwards compatibility or adding an alias) or post the matching write-down if a cash loss is intended.

## Verified-good notes (do not regress)

- The suspected dead reproduction path is **not** dead: `advanceReproductionNight` is live, uses regime-aware `weatherForRunDay`, and resolves timed AI on Night.
- The breed tool and gestation tick both pass `tMaxC` **and** `rhPct` into their heat-fertility functions.
- `thermalBandsForDay` fails loudly when weather is missing; `heatIntakeFactor` clamps to a usable floor; both have unit coverage in `tests/unit/engine/livestock-mitigation.test.ts` and `livestock-husbandry-rewards.test.ts`.
- `shelter` and `microclimate` actions are genuinely exposed, validated, settled and persisted; `get_observation` exposes `tMaxC`, `heatDanger`, `thermalThreshold`, `heatCeilingC`, `heatFertilityCeilingC`, `shelterKind` and `ventilationAirflowHours`.
- Zero-caller anchors are limited to `certifiedMitigationFactor` and `thermalLoadMultiplier` (the latter duplicated); all prompt-named symbols have live callers.


## Implementation status

Implemented and verified in the current tree on 2026-12-30; no finding remains partial or blocked.

| ID | Severity | Status | Files / symbols | Targeted evidence |
|---|---|---|---|---|
| F1 | High | Implemented and verified | `src/farmbench/engine/livestock-tick.ts` — dropped `baselineHeatFactor`, single `thermalFactor` yield leg | `bun test tests/unit/engine/livestock-heat-load-readiness.test.ts` → F1 pass (hot/cool ratio `0.70` = `heatIntakeFactor(41)`, not `0.49`) |
| F2 | High | Implemented and verified | `src/farmbench/runner/lifecycle-drivers-environmental.ts` — `heatLoadLens`, `HEAT_LENS_*`, `heatLensPeakDay`; `src/farmbench/runner/lifecycle-drivers.ts` — `heatLoadSeasonDaily`, lens branch | Seed `3` lens probe: `runLensCounterfactual('livestock-heat-load-farmer','3')` → `pass: true`, `deltaCents: 168` (shelter + ventilation + heat-dome treatment vs open; no health/value proxy). Committed reference delta/hashes for this lens are intentionally stale and were NOT regenerated per operator directive. |
| F3 | Medium | Implemented and verified | `src/farmbench/engine/livestock-genetics.ts` — `syncProtocolConception` accepts `rhPct`; `src/farmbench/engine/advanced-reproduction.ts` — passes `aiWx.relativeHumidityPct` | `bun test tests/unit/engine/livestock-heat-load-readiness.test.ts` → F3 pass (timed-AI equals `conceptionProbability` with RH, lower than dry-only) |
| F4 | Medium | Implemented and verified | `src/farmbench/engine/livestock-ration.ts` — `SHELTER_BARN_HEAT_FACTOR`, graded `heatFactorForHerd` | `bun test tests/unit/engine/livestock-heat-load-readiness.test.ts` → F4 pass (open < windbreak < shelter < barn) |
| F5 | Medium | Implemented and verified | `src/farmbench/engine/observe-alerts.ts` — `forwardHeatWindow`, generic heat/fertility alerts in both `environmentalReadinessAlerts` and `domainObservationAlerts` | `bun test tests/unit/engine/livestock-heat-load-readiness.test.ts` → F5 pass; `bun test tests/unit/entity-readiness/animals-feedlot-cattle.test.ts -t heat` 4/4; `bun test tests/unit/entity-readiness/animals-broiler.test.ts -t heat` 4/4 |
| F6 | Medium | Implemented and verified | `src/farmbench/engine/livestock-ration.ts` — `HerdRationStatus` heat fields; `src/farmbench/engine/observe-views.ts` — `herdClimateProjection`; `src/farmbench/tools/registry/foundation.ts` — passes heat inputs | `bun test tests/unit/engine/livestock-heat-load-readiness.test.ts` → F6 pass |
| F7 | Medium | Implemented and verified | `src/farmbench/engine/observe.ts` — `shelterKind ?? 'open'`; `src/farmbench/tools/registry/foundation.ts` — `ventilationAirflowHours`, `heatIntakeFactor` in `thermal`; provider schema already exposes camelCase `shelterKind`/`herdId`/`airflowHours` (`fallbackArgKeysFor` probe) | `bun test tests/unit/engine/livestock-heat-load-readiness.test.ts` → F7 pass |
| F8 | Medium | Implemented and verified | `src/farmbench/engine/livestock-tick.ts` — dominant-term `enablingTool` and remedy text on `HERD_ATTRITION` | `bun test tests/unit/engine/livestock-heat-load-readiness.test.ts` → F8 pass |
| F9 | Low | Implemented | `src/farmbench/engine/livestock-tick.ts` — `thermalLoadMultiplier(thermalFactor)`; `src/farmbench/engine/livestock-depth.ts` — `HEAT_DANGER_THI = HEAT_BANDS.heatDangerThi` | Static: dedicated `thermalLoadMultiplier` unit test in `livestock-husbandry-rewards.test.ts` passes |
| F10 | Low | Implemented and verified | `src/farmbench/engine/livestock-tick.ts` — `VENTILATION_CENTS_PER_HEAD_HOUR` nightly charge, `powerAvailable` gating of effective airflow | `bun test tests/unit/engine/livestock-heat-load-readiness.test.ts` → F8/F10/F11 pass (ventilation posting present) |
| F11 | Low | Implemented and verified | `src/farmbench/engine/livestock-tick.ts` — `estimatedLossCents` alias, message says "estimated loss"; `tests/unit/engine/livestock-husbandry-cash.test.ts` wording updated | `bun test tests/unit/engine/livestock-heat-load-readiness.test.ts` → F8/F10/F11 pass |
