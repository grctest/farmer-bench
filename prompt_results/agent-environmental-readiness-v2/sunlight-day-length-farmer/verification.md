# Verification

Re-verified on 2026-12-28 against the current `src/` and `lat.md/` tree, plus a fixed-seed runtime probe (`seed 1`).

## Evidence classes

- `source-verified` — read the current source, catalog JSON and `lat.md` docs; ran direct deterministic evaluation of the engine's own pure functions (`quarterlyCropGdd`, `gddForDay`, `photoperiodFactor`, `dayLengthHours`, `daylightHoursForRunDay`, `dailyWeather`).
- `runtime-probed` — `createRun({ seed: '1' })` + `createSession`, invoked tools through `invokeTool` (dispatcher), advanced days with `endPhase` and the session's system set.

No live model provider was called. No files outside the report directory were modified.

## Anchor resolution

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/agronomy.ts#dayLengthHours` | yes | yes | yes (re-export) | 22 |
| `src/farmbench/engine/agronomy.ts#quarterlyCropGdd` | yes | yes | yes | 2 |
| `src/farmbench/engine/agronomy.ts#createAgronomySystem` | yes | yes | yes | 5 |
| `src/farmbench/engine/phenology.ts#gddForDay` | yes | yes | yes | 20 |
| `src/farmbench/engine/phenology.ts#stageForGdd` | yes | yes | yes | 15 |
| `src/farmbench/engine/phenology.ts#photoperiodFactor` | yes | yes | yes | 10 |
| `src/farmbench/engine/phenology.ts#vernalizationProgress` | yes | yes | yes | 11 |
| `src/farmbench/engine/calibrated-weather.ts#AMES_ANCHOR` | yes | yes | yes | 13 |
| `src/farmbench/engine/weather.ts#DailyWeather` | yes | yes | yes | 50 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 16 |
| `src/farmbench/engine/phenology.ts#solarGddModifier` | yes | yes | yes | 2 |
| `src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS` | yes | yes | yes | 7 |
| `src/farmbench/engine/phenology.ts#stageForStandGdd` | yes | yes | yes | 2 |

All anchors resolve; none is declaration-only (each has at least one call site).

## Source files cited

- `src/farmbench/engine/agronomy.ts` — present
- `src/farmbench/engine/calibrated-weather.ts` — present
- `src/farmbench/engine/chill-photoperiod.ts` — present
- `src/farmbench/engine/crop-zones.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/phenology.ts` — present
- `src/farmbench/engine/weather.ts` — present
- `src/farmbench/core/calendar.ts` — present
- `src/farmbench/tools/harvest-gates.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts` / `.json` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/crops.md` | yes |
| `lat.md/weather.md` | yes |
| `lat.md/season-workflows.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-catalog.md` | yes |

## Runtime probe log (seed 1)

Tool calls (via `invokeTool`):

1. `get_field_status` / `get_observation` / `get_climate` day 1 — see [01-orientation.md](01-orientation.md).
2. `borrow_operating_line 5,000,000` → OK.
3. Advance to day 185 (Sep 1). `get_observation` day 185: `dayLengthHours 14.986`, `capacity.daylightHours 12.935`, `solarMjToday 20.9`.
4. `order_input seed-winter_wheat 11,311,053` → `PARTIAL_FILL` 10,179,948 seeds / 9,161,953 cents (delivered day 186).
5. `unlay_machine` × 10 (all machines were `laidUp`) → OK; `configure_machine` → OK.
6. `plant_field {field_id:'F-001', crop:'winter_wheat', seed_units:10179948, zoneIds:['Z-01'], machine_id:'row_crop_tractor_150', operator:'W-owner'}`: day 186 `SMOKE_RESTRICTED`, day 187 `LIGHTNING_WINDOW`, day 188 `OK` (`WO-001`, active, 20 acres).
7. Day-by-day stand trace (`Z-01`):

| day | calendar | stage | gddAccrued | vernalizationHours | cumulativeQuality |
|---|---|---|---|---|---|
| 189 | 9/5 | planted | 0.00 | 4 | 0.931 |
| 190 | 9/6 | emergence | 0.10 | 7 | 0.931 |
| 195 | 9/11 | emergence | 2.21 | 25 | 0.929 |
| 200 | 9/16 | emergence | 7.23 | 43 | 0.925 |
| 205 | 9/21 | emergence | 14.99 | 61 | 0.923 |
| 210 | 9/26 | emergence | 25.44 | 79 | 0.922 |
| 215 | 10/1 | emergence | 39.20 | 97 | 0.917 |
| 220 | 10/6 | emergence | 50.94 | 115 | 0.917 |
| 223 | 10/9 | emergence | 58.42 | 126 | 0.917 |

8. Day 223: farm becomes bankrupt (`insolvent`, `insolventDays ≥ 3`); clock freezes. `get_field_status`: `zones[0] = {zoneId:'Z-01', cropId:'winter_wheat', stage:'emergence'}` and top-level `crop: null` (no GDD/vernalization/photoperiod block). `harvest_field` → `BANKRUPT`. `navBasis: forced`, cash 128,266 cents.

Synthetic confirmation (same seed, in-memory state): a mature zoned winter-wheat stand at day 1 → `harvest_field` = `OUTSIDE_HARVEST_WINDOW` with `{ window: {startDay:127,endDay:507}, requiredHorizonDays:730, yearOffset:1, reason:'year-offset harvest is unreachable in a 365-day run' }`. A zoned winter-wheat stand in `get_field_status` yields `crop: null` and zone rows with only `{zoneId,acres,cropId,stage,yieldPotentialPct}`.

## Deterministic evaluation of the light/thermal functions (seed 1)

- `dayLengthHours(runDay, 42.03)` vs `daylightHoursForRunDay(runDay)`:
  - day 1: 9.00 vs 10.99; day 112 (6/20): 13.45 vs 15.06; day 172 (8/19): 15.07 vs 13.53; day 185 (9/1): 14.99 vs 12.93; day 244 (10/30): 12.95 vs 10.17; day 296 (12/21): 10.48 vs 8.94; day 365 (2/28): 8.98 vs 10.95.
  - `photoperiodFactor` (critical 12 h, sensitivity 0.5): day 1 0.750 vs 0.916; day 185 1.249 vs 1.078; day 244 1.079 vs 0.848.
- `dailyWeather('1', day).solarMj`: day 1 7.7; day 112 19.6; day 185 20.9; day 296 15.8; day 365 9.0.
- Winter-wheat GDD (base 0, upper 25) summed through `quarterlyCropGdd` (4 ticks/day):
  - day 1→365 whole-field, solar+photoperiod, chilling satisfied: ≈ 4,680 GDD.
  - day 185→365: ≈ 1,404 GDD (max, chilled) vs 1,650 target and 1,568 mature threshold.
  - actual probe (with the chilling ramp): 58.42 GDD by day 223.

## Summary

- Anchors checked: 13; missing: 0; zero-caller: 0.
- Runtime probe executed: yes (seed 1) — planted winter wheat day 188, trace to day 223, bankruptcy.
- Verdict: **Blocked for a light-paced profitable year** (see [README.md](README.md)).

---

## Implementation verification (2026-12-30)

Targeted commands and results after the fixes:

| Command | Result |
|---|---|
| `bun test tests/unit/engine/sunlight-day-length-readiness.test.ts` | 8 pass, 0 fail — F-01/F-02/F-03/F-04/F-06/F-07/F-10/F-11 |
| `bun test tests/unit/engine/enh-weather-calibration.test.ts -t "maturity timing"` | 1 pass, 0 fail |
| `bun test tests/unit/engine/crop-zones.test.ts` | 14 pass, 0 fail |
| `bun test tests/unit/core/calendar.test.ts` | pass |
| `bunx biome check` on touched source/test files | clean (formatting applied) |

Observed post-fix values (seed 1):

- `daylightHoursForRunDay`: day 1 = 10.99 h, day 113 (June 20) = 15.06 h, day 296 (Dec 21) = 8.94 h.
- `dailyWeather('1', day).solarMj` peaks at day 113 (June solstice), not day 185.
- Spring barley (`photoperiod_response: long_day`) matures on day 104 and is inside its Jul 5–Aug 10 harvest window.
- Winter wheat seed: 96 lb/ac × $0.30/lb × 20 acres = $576 (57,600 cents), affordable against opening cash.

Unrelated pre-existing failure (not caused by these edits): `tests/unit/entity-readiness/crops-winter-wheat.test.ts` WW-03 `fungicideSprayedAtHead`.
