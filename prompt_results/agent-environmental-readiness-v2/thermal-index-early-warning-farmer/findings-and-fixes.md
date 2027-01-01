# Findings and fixes

Re-derived on 2026-12-28 from the current `src/` and `lat.md/` tree for
`prompts/environmental-prompts/31-thermal-index-early-warning-farmer.md`.

Method: static source verification plus two fixed-seed runtime probes
(`createRun({seed:1})` dispatcher day 1; 365-day seeded weather census).
Evidence classes: `source-verified` and `runtime-probed`. A full 365-day
dispatcher season was not executed.

## Summary

- The prompt's "no live tick or tool caller" hypothesis is **false**: the
  indices run in the tick (`thermalReserveForHerd`), the observation
  (`herdClimateProjection`), `get_herd_status` and breeding
  (`thiConceptionPenalty`).
- No blocking (High) defect found.
- Six Medium/Low findings are recorded below; all are localized.

## Findings

### F-1 — Medium — Two heat-danger rules disagree; the fixed THI-80 rule is dead at runtime

- Where: `src/farmbench/engine/livestock-depth.ts:255` (`HEAT_DANGER_THI`),
  `livestock-depth.ts:281` (`heatStressDanger`), `livestock-depth.ts:300`
  (`stressIsDangerous`).
- Evidence: `heatStressDanger(tMaxC, rh)` is the live rule
  (`observe-views.ts:6274`, `foundation.ts:637`). `stressIsDangerous(thi, 'heat')`
  compares against the fixed `80` and has **no runtime caller** (tests only).
  At 30% RH, `THI(32 °C) = 78`, so `stressIsDangerous(...,'heat')` is false
  while the tick's 32 °C band is active. Seed-1 census: 33 dynamic heat days
  vs 78 fixed-THI-80 days, 45 disagreeing days.
- Why it matters: `stressIsDangerous` is a public API helper; a caller using it
  for heat gets an answer inconsistent with the tick and the observation.
- Fix (choose one):
  - **Preferred:** make the dynamic rule the single authority. Delete
    `HEAT_DANGER_THI` or mark it deprecated; change `stressIsDangerous` so a
    `'heat'` call takes the humidity-aware threshold (or accept
    `(tMaxC, rhPct)` for heat). Update
    `tests/unit/engine/w6-livestock-environment.test.ts:44-46` and
    `tests/unit/reachable-thresholds.test.ts:349-350`.
  - **Minimal:** stop exporting `HEAT_DANGER_THI` from the public facets and
    remove the `'heat'` branch from `stressIsDangerous`, leaving
    `heatStressDanger` as the only heat rule.
- Regression check: add a table-driven test asserting
  `stressIsDangerous(heatStressIndex(32, rh), 'heat')` (or the replacement) equals
  `heatStressDanger(32, rh)` for `rh ∈ {20, 30, 50, 70, 90}`.

### F-2 — Medium — Danger booleans carry no enabling tool

- Where: `src/farmbench/engine/observe-views.ts:6263` (`herdClimateProjection`)
  and `src/farmbench/tools/registry/foundation.ts:624` (`thermal`).
- Evidence: alerts and notices attach `enablingTool`, but `heatDanger` and
  `coldDanger` are bare booleans.
- Fix: add `thermalEnablingTool: 'manage_livestock action:shelter'` (and
  optionally `thermalAction`), or nest the block as
  `thermal: { ..., enablingTool }`. Update both surfaces so they cannot drift.
- Regression check: extend `tests/unit/r46b-agent3-herd-climate.test.ts` to
  assert the enabling tool is present.

### F-3 — Medium — Heat forecast alerts are species-gated; cold has no forecast alert

- Where: `src/farmbench/engine/observe-alerts.ts:2018` (layer),
  `observe-alerts.ts:2044` (feedlot), `observe-alerts.ts:3519` (broiler);
  cold notice at `src/farmbench/engine/livestock-tick.ts:309`.
- Evidence: `dairy_cow`, `beef_cow_calf`, `sheep`, `swine` and `guardian_dog`
  get only the same-day boolean. The only cold warning is the Night
  `COLD_STRESS_DANGER` notice, emitted by the tick that already applied the
  penalty.
- Fix:
  - Generalise the layer heat-window alert to every species whose band starts at
    32 °C, using the species `HEAT_BANDS` or a small per-species threshold map.
  - Add a cold-window alert: for `offset` 1..3 from `clock.day`, call
    `forecastWeatherWithConfidence`, compute
    `coldStressIndex(forecast.tMinC, forecast.windMs)`, and emit a high alert
    when `<= COLD_DANGER_WINDCHILL_C` with
    `enablingTool: 'manage_livestock action:shelter'`.
- Regression check: unit test the new alert for `dairy_cow`/`sheep` and a
  negative case.

### F-4 — Low — Forecast tools omit THI, wind chill and danger flags

- Where: `src/farmbench/tools/registry/observe.ts:557` (`get_weather_forecast`),
  `src/farmbench/engine/observe-views.ts:3435` (`forecastOutlook`).
- Evidence: both publish raw `tMinC`/`tMaxC`/`windMs`/`relativeHumidityPct`
  bands but not the derived indices. The observation's current-day herd block
  does publish them, so the forecast surface is the only one that does not.
- Fix: map each forecast row through `heatStressIndex` / `coldStressIndex` and
  attach `heatDanger` / `coldDanger` (using the F-1 unified rule). Reuse
  `herdClimateProjection` logic in a shared helper to avoid drift.
- Regression check: assert a `forecastWeatherWithConfidence` row yields the same
  `thi` as `herdClimateProjection` for the same day/inputs.

### F-5 — Low — Design docs do not describe the thermal index contract

- Where: `lat.md/livestock-systems.md` and `lat.md/weather.md` (no thermal
  section); the only mention is `lat.md/api-barrels.md`.
- Evidence: a reader following the prompt's "read these docs first" instruction
  cannot learn the THI/wind-chill formula, `HEAT_DANGER_THI = 80`,
  `COLD_DANGER_WINDCHILL_C = -12`, the 32 °C band, or the forecast-alert
  contract from the docs.
- Fix: add a `Thermal indices` section to `lat.md/livestock-systems.md`
  documenting the helpers, thresholds, tick consumers (`thermalReserveForHerd`,
  `mitigateThermalLoad`, `heatFactorForHerd`, `thiConceptionPenalty`) and the
  alert/notice contract; link it from `lat.md/weather.md`.
- Regression check: `bun run lat-coverage` / doc-link checks.

### F-6 — Low — Heat-window alerts can be dropped from the prompt

- Where: `src/farmbench/engine/observe-alerts.ts:2018` (layer `medium`),
  `3519` (broiler `medium`); ranking at
  `src/farmbench/providers/prompt.ts:296` (`selectPromptAlerts`).
- Evidence: the prompt keeps a bounded severity-ranked alert slice; medium
  alerts are dropped before high ones.
- Fix: raise the heat-window alert severity to `high` (matching the feedlot
  alert) so it survives truncation.
- Regression check: build a prompt with >N high-severity alerts and assert the
  heat-window alert survives.

### F-7 — Low — Dynamic heat threshold can fire slightly below the 32 °C tick band

- Where: `src/farmbench/engine/livestock-depth.ts:275` vs
  `src/farmbench/engine/livestock-ration.ts:831`.
- Evidence: the dynamic threshold compares rounded THI values; seed 1 had a
  heat-danger day at `tMaxC = 31.4` (RH 55.2). The tick's heat penalty starts at
  `tMaxC >= 32`.
- Fix: compute `heatStressDanger` from the unrounded indices, or clamp the
  threshold comparison so it cannot fire below `HEAT_STRESS_TEMP_C`:
  `return tMaxC >= HEAT_STRESS_TEMP_C || heatStressIndex(tMaxC, rh) > heatStressThresholdForHumidity(rh)`.

### F-8 — Info — The stored lens counterfactual is a declared proxy

- Where: `src/farmbench/runner/lifecycle-drivers-environmental.ts:1094`.
- Evidence: `herdLens('thermal-index-early-warning-farmer', ...)` patches a herd
  from `HEALTHY` to `WEAK`; it does not run `heatStressIndex`/`coldStressIndex`.
- Fix: either note the proxy in the counterfactual metadata, or add a true
  thermal counterfactual that runs a seed-1 season twice (sheltered vs open)
  and compares terminal NAV.

## Exact file / symbol index

| File | Symbol | Role |
|---|---|---|
| `src/farmbench/engine/livestock-depth.ts` | `heatStressIndex`, `heatStressThresholdForHumidity`, `heatStressDanger`, `coldStressIndex`, `stressIsDangerous`, `HEAT_DANGER_THI`, `COLD_DANGER_WINDCHILL_C` | index math and thresholds |
| `src/farmbench/engine/livestock.ts` | re-exports the above | barrel export |
| `src/farmbench/engine/livestock-tick.ts` | `thermalReserveForHerd` | live tick consumer |
| `src/farmbench/engine/livestock-ration.ts` | `HEAT_BANDS`, `heatIntakeFactor`, `heatFactorForHerd`, `mitigateThermalLoad`, `thermalBandsForDay`, `shelterThermalRelief` | heat/cold bands and mitigation |
| `src/farmbench/engine/livestock-breeding.ts` | `thiConceptionPenalty`, `gestationLossProbability` | breeding loss consumer |
| `src/farmbench/engine/observe-views.ts` | `herdClimateProjection` | observation projection |
| `src/farmbench/engine/observe.ts` | `buildObservation` | observation assembly |
| `src/farmbench/tools/registry/foundation.ts` | `get_herd_status` `thermal` block | tool delivery |
| `src/farmbench/engine/observe-alerts.ts` | heat-window alerts, notices map | alert delivery |
| `src/farmbench/tools/livestock/registry-livestock-followups.ts` | `shelterFollowup` | response mutation |
| `src/farmbench/tools/livestock/registry-livestock-husbandry.ts` | `microclimateLivestock` | response mutation |

## Implementation status

Re-verified against current `src/` on 2026-12-30 after implementing every
finding in this report.

| Finding | Severity | Status | Files / symbols | Targeted test evidence |
|---|---|---|---|---|
| F-1 Two heat-danger rules disagree | Medium | Implemented and verified | `livestock-depth.ts` `stressIsDangerous` (heat overload takes `rhPct`, uses `heatStressThresholdForHumidity`), `HEAT_DANGER_THI` deprecated comment; `w6-livestock-environment.test.ts` | `bun test tests/unit/engine/w6-livestock-environment.test.ts` — pass |
| F-2 Danger booleans carry no enabling tool | Medium | Implemented and verified | `livestock-depth.ts` `THERMAL_ENABLING_TOOL`; `observe-views.ts` `herdClimateProjection`; `foundation.ts` `get_herd_status.thermal`; `observe.ts` `HerdObservation`; `r46b-agent3-herd-climate.test.ts` | `bun test tests/unit/r46b-agent3-herd-climate.test.ts` and `tests/unit/engine/thermal-early-warning-delivery.test.ts` — pass |
| F-3 Heat alerts species-gated; cold has no forecast alert | Medium | Implemented and verified | `observe-alerts.ts` `forwardHeatWindow` for every species (both `environmentalReadinessAlerts` and `domainObservationAlerts`), `herd:cold_window` in both surfaces, `observe-alerts.ts` notice map + `livestock-tick.ts` `COLD_STRESS_DANGER` action hint | `tests/unit/engine/thermal-early-warning-delivery.test.ts` (F-3) — pass |
| F-4 Forecast tools omit THI / wind chill / danger flags | Low | Implemented and verified | `observe-alerts.ts` `PublishedForecastBandDay` + `publishedForecastBand`; `tools/registry/observe.ts` `get_weather_forecast` rows + description | `tests/unit/engine/thermal-early-warning-delivery.test.ts` (F-4) + `enh-forecast-band-uncertainty.test.ts` — pass |
| F-5 lat.md does not describe the thermal contract | Low | Implemented and verified | `lat.md/livestock-systems.md` `## Thermal indices`; `lat.md/weather.md` Forecasts link | source checked; lat coverage unchanged (files already referenced) |
| F-6 Heat-window alerts can be dropped (medium) | Low | Implemented and verified | `observe-alerts.ts` both heat-window emitters now `severity: 'high'` | `tests/unit/engine/thermal-early-warning-delivery.test.ts` (F-6) — pass |
| F-7 Dynamic heat threshold can fire below 32 C | Low | Implemented and verified | `livestock-depth.ts` `rawHeatStressIndex` + unrounded `heatStressDanger` | `w6-livestock-environment.test.ts` (F-1/F-7) + `thermal-early-warning-delivery.test.ts` (F-1) — pass |
| F-8 Lens counterfactual was a declared proxy | Info | Implemented and verified (was already in tree) | `lifecycle-drivers-environmental.ts` `heatLoadLens` (sheltered vs exposed at seed heat peak) | source verified |

### Targeted verification commands

```
bun test tests/unit/engine/thermal-early-warning-delivery.test.ts   # 5 pass
bun test tests/unit/engine/w6-livestock-environment.test.ts         # pass
bun test tests/unit/r46b-agent3-herd-climate.test.ts                # pass
bun test tests/unit/engine/enh-forecast-band-uncertainty.test.ts    # 3 pass
bun test tests/unit/reachable-thresholds.test.ts                    # heat/frost gate pass (1 unrelated tile-drainage failure)
bun test tests/unit/enabling-tool-integrity.test.ts                 # notice-code pass (1 unrelated get_apiary_status failure)
```

No finding is blocked or left partially implemented.
