# Verification

Re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree.

## Evidence classes

- `source-verified`: every symbol, threshold and wiring claim below was read in
  the current source.
- `runtime-probed`: fixed-seed (`seed: 1`) dispatcher probe plus a 365-day
  seeded weather census.
- Not probed: a full 1,460-phase season and a NAV counterfactual (see
  `07-profit.md`).

## Prompt anchor checks

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | >1 |
| `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty` | yes | yes | yes | 2 |
| `src/farmbench/engine/livestock-constants.ts#WELFARE_MINIMUM_STANDARD` | yes | yes | yes | >1 |
| `src/farmbench/engine/calibrated-livestock.ts#normalizeCalibratedSpeciesId` | yes | yes | yes | 3 |

Both "no live caller" hypotheses were checked and rejected:

- `heatStressIndex` — called in `observe-views.ts:6269` and `foundation.ts:626`.
- `coldStressIndex` — called in `livestock-tick.ts:241`, `observe-views.ts:6270`
  and `foundation.ts:630`.
- `stressIsDangerous` — called at runtime with `'cold'` in `livestock-tick.ts:242`,
  `observe-views.ts:6278` and `foundation.ts:641`; the `'heat'` branch has no
  runtime caller (see F-1).

## Source files cited

- `src/farmbench/engine/livestock-depth.ts`
- `src/farmbench/engine/livestock.ts`
- `src/farmbench/engine/livestock-tick.ts`
- `src/farmbench/engine/livestock-ration.ts`
- `src/farmbench/engine/livestock-breeding.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/safety-system.ts`
- `src/farmbench/tools/registry/foundation.ts`
- `src/farmbench/tools/registry/observe.ts`
- `src/farmbench/tools/livestock/registry-livestock-followups.ts`
- `src/farmbench/tools/livestock/registry-livestock-husbandry.ts`
- `src/farmbench/providers/prompt.ts`
- `src/farmbench/runner/lifecycle-drivers-environmental.ts`
- `src/farmbench/public/engine.ts`, `src/farmbench/public/engine-livestock.ts`

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/livestock-systems.md` | yes (no thermal section) |
| `lat.md/weather.md` | yes (no thermal section) |
| `lat.md/information-programs.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/api-barrels.md` | yes (only thermal mention: `heatStressIndex`) |

## Dispatcher probe (runtime-probed)

`createRun({ seed: 1 })`, day 1 morning:

- `get_observation` herd H-001: `thi: 53`, `windChillC: -9`, `heatDanger: false`,
  `coldDanger: false`, `thermalThreshold: 86`, `heatCeilingC: 38`,
  `heatFertilityCeilingC: 38`.
- `get_observation` weather: `tMaxC: 11.6`, `tMinC: -1.3`,
  `relativeHumidityPct: 80.9`, `windMs: 11.1`.
- `get_herd_status` `thermal`: `thi: 53`, `windChillC: -9`, `heatDanger: false`,
  `coldDanger: false`, `heatThreshold: 86`, `coldThreshold: -12`,
  `shelterKind: "open"`.
- Recomputed from the same `weatherForStateRead` day-1 record: THI 53, wind
  chill -9 — matches both surfaces.

## 365-day seeded weather census (runtime-probed)

Seed 1, year 0, run-persisted climate via `weatherForStateRead`:

- Dynamic heat-danger days (`heatStressDanger`): 33
- Fixed THI-80 days (`stressIsDangerous(thi,'heat')`): 78
- Days where the two heat rules disagree: 45
- Cold-danger days (`stressIsDangerous(wc,'cold')`): 48
- Max THI: 92 (day 150)
- Min wind chill: -19 °C (day 309)
- Max wind: 12.5 m/s
- Min `tMaxC` on a dynamic heat-danger day: 31.4 °C
- Min `tMinC` on a cold-danger day: -10.4 °C

## Summary

- Prompt anchors checked: 4, missing: 0
- Zero-caller index helpers: 0
- Live heat rule vs fixed THI-80 rule disagreements (seed 1): 45 days

## Implementation re-verification (2026-12-30)

All findings were implemented in current `src/` and re-checked with targeted
tests only (no full suite).

### Targeted commands and results

| Command | Result |
|---|---|
| `bun test tests/unit/engine/thermal-early-warning-delivery.test.ts` | 5 pass, 0 fail (F-1, F-2, F-3, F-4, F-6, F-7) |
| `bun test tests/unit/engine/w6-livestock-environment.test.ts` | all pass (updated F-1/F-7 assertions) |
| `bun test tests/unit/r46b-agent3-herd-climate.test.ts` | pass (F-2 `thermalEnablingTool`) |
| `bun test tests/unit/engine/enh-forecast-band-uncertainty.test.ts` | 3 pass (F-4 published band parity) |
| `bun test tests/unit/reachable-thresholds.test.ts` | heat/frost gate pass; 1 unrelated pre-existing tile-drainage failure (`live soil settlement applies tile flux and persists pond depth`) |
| `bun test tests/unit/enabling-tool-integrity.test.ts` | notice-code map pass; 1 unrelated pre-existing `get_apiary_status` unknown-tool failure |

### Source checks

- `stressIsDangerous` has no remaining fixed-80 heat decision; `HEAT_DANGER_THI`
  appears only in the legacy reference export and tests.
- `heatStressDanger` compares unrounded THI so it cannot cross below
  `HEAT_STRESS_TEMP_C` (32 °C); `heatStressDanger(31.4, 55.2) === false`.
- `herdClimateProjection` and `get_herd_status.thermal` both publish
  `thermalEnablingTool`/`enablingTool` = `manage_livestock action:shelter` from
  one `THERMAL_ENABLING_TOOL` constant.
- `publishedForecastBand` and `get_weather_forecast` rows publish `thi`,
  `windChillC`, `heatDanger`, `coldDanger` and `thermalEnablingTool`; a parity
  test pins the forecast THI to `herdClimateProjection`.
- Both heat-window alert surfaces emit `severity: 'high'`; both emit
  `herd:cold_window` alerts; the `COLD_STRESS_DANGER` notice names
  `manage_livestock action:shelter`.
- `lat.md/livestock-systems.md` now has a `Thermal indices` section linked from
  `lat.md/weather.md`.
- `thermal-index-early-warning-farmer` uses `heatLoadLens` (sheltered vs
  exposed) rather than a herd-health proxy.
