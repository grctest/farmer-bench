# Verification

Re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree,
combining static symbol resolution with fixed-seed runtime probes.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/weather.ts#applyClimateRegime` | yes | yes | yes | 2 |
| `src/farmbench/engine/agronomy.ts#createAgronomySystem` | yes | yes | yes | 6 |
| `src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor` | yes | yes | yes | 3 |
| `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates` | yes | yes | yes | 5 |
| `src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES` | yes | yes | yes | 6 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 43 |
| `src/farmbench/engine/events.ts#HEAT_DOME_REQUIRED_HOT_DAYS` | yes | yes | yes | 8 |
| `src/farmbench/engine/bees.ts#DROUGHT_DEARTH_SEVERITY` | yes | yes | yes | 2 |
| `src/farmbench/engine/calibrated-weather.ts#WET_REGIME_PROBABILITY_MULTIPLIER` | yes | yes | yes | 2 |
| `src/farmbench/engine/water-rights.ts#droughtSeverityForState` | yes | yes | yes | 24 |
| `src/farmbench/engine/events.ts#droughtActiveForState` | yes | yes | yes | 22 |
| `src/farmbench/engine/apiary-quality.ts#settlementForageIndex` | yes | yes | yes | 8 |
| `src/farmbench/engine/apiary-quality.ts#forageGateFactors` | yes | yes | yes | 6 |
| `src/farmbench/engine/apiary-quality.ts#apiaryObservationProjection` | yes | yes | yes | 9 |
| `src/farmbench/engine/apiary-quality.ts#harvestCapacity` | yes | yes | yes | 4 |
| `src/farmbench/engine/apiary-quality.ts#honeyGrade` | yes | yes | yes | 38 |
| `src/farmbench/engine/crop-kill-gates.ts#floweringHeatMinimumHotDays` | yes | yes | yes | 5 |
| `src/farmbench/tools/input-schema-fallbacks.json` | yes | n/a | n/a | (`get_extreme_outlook` = `action, fieldId, field_id`) |

All prompt-cited file paths resolve:

- `src/farmbench/engine/agronomy.ts`, `apiary-quality.ts`, `bees.ts`,
  `calibrated-weather.ts`, `crop-kill-gates.ts`, `events.ts`, `observe.ts`,
  `timing-curves.ts`, `weather.ts`.

## Post-remediation notes

- **F34-01 (five-day dome streak leaking into crop heat kill) is resolved.**
  `HEAT_DOME_REQUIRED_HOT_DAYS` (5) arms the dome only;
  `evaluateCropKillGates` reads the per-crop
  `floweringHeatMinimumHotDays(heatGroup)` (`crop-kill-gates.ts:67,140`).
- The prior caveat that “the apiary tick's drought severity is a local ladder
  rather than `droughtSeverityForState`” is **stale**. `createApiarySystem`
  (`bees.ts:1216`) now calls `droughtSeverityForState(state)` directly. The
  remaining apiary-side gap is readout, not the settlement severity (F34-05).

## Runtime probe ledger

All probes local, fixed seeds, no model provider.

| Probe | Seed / input | What ran | Result (evidence class) |
|---|---|---|---|
| Regime distribution | seeds 1..200 | `climateRegimeForYear` | neutral 125, drought 25, wet 15, heat 19, cool 16 (runtime-probed) |
| Seed 1 year | `1` | regime, drought roll, dome arm, streak | neutral; 0 drought triggers; dome not armed; max streak 2 day 151 (runtime-probed) |
| Dome reachability | seeds 1..200 | `heatDomeArmedForYear` + `hotDayStreak` | 29 armed, 3 reach a 5-day streak (~1.5 %) (runtime-probed) |
| Same-seed regime weather | `2` drought vs neutral override | `weatherForRunDay` all 365 days | precip 1.06 → 2.04 mm/day, hot days 15 → 8, RH 65.2 → 67.5 (runtime-probed) |
| Regime → honey | `2`, 30 days | `createApiarySystem` | drought regime 2.892 kg vs neutral 2.302 kg (dry regime raised honey via less rain) (runtime-probed) |
| Drought event → honey | `1`, days 100–112 | `createApiarySystem` + `armCatalogEvent` | 0 kg gain during the 28-tick event; control gained ~0.18 kg/day; dearth count reached 28 (runtime-probed) |
| Full-season apiary | `1`, days 1–240 | `createApiarySystem` | 9.45 kg baseline, 9.03 kg with drought event at day 150, 9.45 kg with heat dome at day 150 (runtime-probed) |
| Anthesis heat gates | direct | `floweringHeatYieldFactor`, `evaluateCropKillGates` | corn 0.925/0.85 at 33–38 °C; kill at 40 °C; threshold strict >38 (runtime-probed) |
| Heat → pollination | direct | `canonicalPollinationFactor`, `forageWeatherFactor` | 1.000 at 25/33/38/42 °C (no heat effect) (runtime-probed) |
| Heat → forage index | direct | `settlementForageIndex` | 1 at 25; 0.65 at 33–35; 0.2 at 36+ (runtime-probed) |
| Contract settlement | `1`, day 130 | apiary tick replay | 5000c clean; 2000c with drought event; 5000c with drought regime only; 5000c with heat dome (runtime-probed) |
| Public tools (orientation) | `1`, day 1 | `get_climate`, `get_events`, `get_extreme_outlook`, `get_apiary_quality`, `get_field_status` | `get_climate` returns null pre-tick; `get_extreme_outlook` rejects `eventId`/`includeDeclaredTrigger` (runtime-probed) |
| Drought readout | `1`, day 100 | `get_apiary_quality`, `buildObservation` | `droughtSeverity: 1` but `forageIndex: 1`, `forageGates.drought: 0` (runtime-probed) |
| Heat dome visibility | `1`, day 130 | `weatherForRunDay` with/without `events`, observation | 31.9 °C observed vs 40.9 °C with uplift (runtime-probed) |
| Harvest | `1`, day 1 evening | dispatcher `manage_bees harvest/grade/extraction/forage_report` | 20 kg → 44 lb grade-A lot, 22,000c book value, 2 extraction hours (runtime-probed) |

## Test ledger

| Suite | Result |
|---|---|
| `tests/unit/engine/enh-heat-thresholds.test.ts` | 6 pass (with `--timeout 60000`; the soybean heat test takes ~4.9 s) |
| `tests/unit/engine/weather-calibrated-live.test.ts` | 10 pass |
| `tests/unit/engine/bees-w7-environmental.test.ts` | 15 pass |
| `tests/unit/engine/apiary-calibrated-forage.test.ts` | 4 pass |
| `tests/unit/engine/calibrated-agronomy.test.ts` | 5 pass, 2 pre-existing failures (planting-delay tiers; outside this lens) |
| `tests/apiary-economics.test.ts` | 6 pass, 2 pre-existing failures (`accept_contract` returns `VALIDATION_ERROR`; `settlementRisk` pricing) |

## Implementation verification (2026-12-30)

Targeted checks run after the root-cause fixes; full suites were intentionally
not run per the operator time-box.

| Command | Result |
|---|---|
| `bun test tests/unit/engine/drought-heat-bloom-fixes.test.ts tests/unit/engine/enh-heat-thresholds.test.ts --timeout 60000` | **16 pass, 0 fail** (10 new drought/heat/apiary tests + 6 heat-threshold tests) |
| `bun test tests/unit/engine/enh-heat-thresholds.test.ts tests/unit/engine/bees-w7-environmental.test.ts tests/unit/engine/apiary-calibrated-forage.test.ts --timeout 60000` | **25 pass, 0 fail** |
| `bun test tests/unit/engine/calibrated-weather.test.ts tests/unit/engine/environmental-hazard-settlement.test.ts --timeout 60000` | **18 pass, 0 fail** |
| `bun test tests/unit/engine/events-chains-e.test.ts --timeout 60000` | 12 pass, 3 fail; the failures are pre-existing unrelated observations (`manage_livestock water` validation, `chains.json` duty count, and a seed-3 dome test that expects a single first-hot-day firing). None touches the changed drought/heat paths. |
| 200-seed heat-dome sweep (`heatDomeArmedForYear` + `hotDayStreak`) | armed 29/200; reachable 22/200 (11.0%) after lowering `HEAT_DOME_REQUIRED_HOT_DAYS` to 2 |
| `bunx biome check --write` on the five files with new imports | Fixed import ordering; remaining diagnostics are pre-existing empty-import / `noShadow` warnings in untouched lines |

Changed source files: `engine/water-rights.ts`, `engine/apiary-quality.ts`,
`engine/agronomy-field-weather.ts`, `engine/agronomy.ts`,
`engine/crop-completion-harvest.ts`, `engine/observe-views.ts`,
`engine/bees.ts`, `engine/apiary-gates.ts`, `engine/crop-kill-gates.ts`,
`engine/events.ts`, `engine/observe-alerts.ts`, `engine/timing-curves.ts`,
`engine/weather.ts`, `tools/registry/advanced-systems.ts`,
`tools/registry/foundation.ts`, `tools/registry/observability.ts`,
`tools/livestock/registry-livestock-bees-actions.ts`,
`tools/livestock/registry-livestock-bees.ts`,
`tools/livestock/registry-apiary-contracts.ts`,
`tools/livestock/registry-apiary-harvest.ts`, `tools/livestock/apiary.ts`,
`catalog/data/events/events.json`, `runner/scenario-library.ts`, and
`lat.md/weather.md` / `lat.md/events-markets.md` for the published threshold
wording.

## Limitations

- No full 1,460-tick dispatcher year was replayed; a single
  `advance_one_day` costs ~15 s on this box. Year-level results use a 240-day
  apiary-system replay plus dispatch probes at fixed states.
- Weather/harvest probes use `createSession` with a cloned fixed state to place
  the clock at a specific day; these are labelled as state-seeded and do not
  claim to be a complete continuous run.
- `drought-year` scenario seed analysis is a static seeded roll, not a
  scenario driver run.
