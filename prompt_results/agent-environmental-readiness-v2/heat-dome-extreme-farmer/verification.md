# Verification

Re-derived on 2026-12-28 against the current `src/` and `lat.md/` tree.
Evidence classes: `source-verified` and `runtime-probed`.

## Source symbol anchors (source-verified)

Every anchor was checked for file presence and identifier occurrence in the
current tree.

| Anchor | File | Symbol |
|---|---|---|
| `src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES` | yes | yes |
| `src/farmbench/engine/calibrated-weather.ts#extremeEnabled` | yes | yes |
| `src/farmbench/engine/calibrated-weather.ts#extremeAnnualProbability` | yes | yes |
| `src/farmbench/engine/calibrated-weather.ts#extremeSeverityMidpoint` | yes | yes |
| `src/farmbench/engine/calibrated-weather.ts#extremeTriggerBasis` | yes | yes |
| `src/farmbench/engine/events-breadth.ts#EVENT_MAGNITUDES` | yes | yes |
| `src/farmbench/engine/events-breadth.ts#eventMagnitude` | yes | yes |
| `src/farmbench/engine/events.ts#compoundEventFactor` | yes | yes |
| `src/farmbench/engine/events.ts#activeHazardCount` | yes | yes |
| `src/farmbench/engine/events.ts#compoundLossFactor` | yes | yes |
| `src/farmbench/engine/events.ts#HEAT_DOME_REQUIRED_HOT_DAYS` | yes | yes |
| `src/farmbench/engine/events.ts#HEAT_DOME_TRIGGER_TEMP_C` | yes | yes |
| `src/farmbench/engine/events.ts#hotDayStreak` | yes | yes |
| `src/farmbench/engine/events.ts#heatDomeArmedForYear` | yes | yes |
| `src/farmbench/engine/events.ts#heatDomeTriggerBand` | yes | yes |
| `src/farmbench/engine/events.ts#heatDomeLiveBand` | yes | yes |
| `src/farmbench/engine/events.ts#armCatalogEvent` | yes | yes |
| `src/farmbench/engine/events.ts#createEventSystem` | yes | yes |
| `src/farmbench/engine/weather.ts#applyClimateRegime` | yes | yes |
| `src/farmbench/engine/weather.ts#createClimateSystem` | yes | yes |
| `src/farmbench/engine/weather.ts#weatherForRunDay` | yes | yes |
| `src/farmbench/engine/weather.ts#weatherForStateRead` | yes | yes |
| `src/farmbench/engine/weather.ts#weatherForField` | yes | yes |
| `src/farmbench/engine/weather.ts#activeHeatDomeUpliftC` | yes | yes |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes |
| `src/farmbench/engine/observe-views.ts#projectWeatherView` | yes | yes |
| `src/farmbench/tools/registry/events.ts#eventsToolEntries` | yes | yes |
| `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates` | yes | yes |
| `src/farmbench/engine/crop-kill-gates.ts#floweringHeatMinimumHotDays` | yes | yes |
| `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES` | yes | yes |
| `src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor` | yes | yes |
| `src/farmbench/engine/disaster-aid.ts#FORAGE_DISASTER_EVENTS` | yes | yes |
| `src/farmbench/engine/insurance-engine.ts#PREVENTED_PLANTING_EVENT_IDS` | yes | yes |
| `src/farmbench/engine/insurance-engine.ts#insuranceForceMajeurePolicy` | yes | yes |
| `src/farmbench/runner/lifecycle-drivers-environmental.ts#V6_PERSONA_LENSES` | yes | yes |

## lat.md references consulted

- `lat.md/events-markets.md` — Events, event magnitude/breadth, planting windows.
- `lat.md/weather.md` — Daily weather, climate regimes, seed and rate authority.
- `lat.md/validity.md` — calibrated ranges and return intervals (context).
- `lat.md/tool-domains.md` — schema fallbacks, result codes.
- `lat.md/tool-catalog.md` — observation/events tools.
- `lat.md/environmental-systems.md`, `lat.md/simulation.md`, `lat.md/tools.md`,
  `lat.md/crop-operations.md`, `lat.md/scoring.md`, `lat.md/season-workflows.md`,
  plus root `README.md`.

## Runtime probes (runtime-probed)

All probes ran locally against the current tree (Bun 1.5.0); no live model
provider was invoked. Probe scripts are reproducible from the command list
below; they were written to `/tmp/hd/` and are not part of the deliverable.

| # | Probe | Result |
|---|---|---|
| P1 | 60-seed scan of `heatDomeArmedForYear` + `hotDayStreak` | 5/60 armed; 3/60 have streak ≥5 |
| P2 | 300-seed sweep (arm × streak) | 1 firing seed (151); 50 armed-no-streak, 10 streak-no-arm |
| P3 | 1,000-seed sweep | armed 176 (17.6 %); streak≥5 24 (2.4 %); **both 5 (0.5 %)**; firing seeds 151/468/646/863/906 |
| P4 | Dispatcher `get_extreme_outlook`, `get_observation`, `get_field_status`, `get_climate` (seed 1 / seed 3) | outlook OK; observation `weather.heatDome` OK; `get_climate` has no extreme pack; seed 1 max streak 2 |
| P5 | Dispatcher `arm_disaster_campaign {eventId:'heat_dome',startDay:3}` + 3× `advance_one_day` | arms; becomes active day 3; `tMaxUpliftC 9`, `impactBandMidpoint 0.075`; settlement `tMax 19.5` vs observation `tMax 10.5` |
| P6 | Pure `evaluateCropKillGates` (corn flowering, tMax 36, domeLoss 0.075) | factor 0.856 → 0.509 across hotDays 0→5 (no-dome day1 0.925) |
| P7 | `createEventSystem` replay, seed 151, days 130–146 | dome created on days 136, 137, 138 (3 events, factors 1/1.25/1.5) |
| P8 | `compoundLossFactor` with dome(1)+hail(1.5) | returns 1 (first active) instead of 1.5 |
| P9 | Schema export + dispatch validation for `get_extreme_outlook` | `includeDeclaredTrigger` / `eventId` rejected (`VALIDATION_ERROR`) |
| P10 | `bun test tests/unit/engine/events-chains-e.test.ts -t "seeded hot night"` | FAIL (seed 3 first hot day is a 1-day streak) |
| P11 | `bun test tests/unit/engine/enh-heat-thresholds.test.ts` | 5 pass, 1 fail (soybean case timed out at 5 s) |
| P12 | Seed-151 corn flowering window from GDD (planting days 50/62/75) | days 132–152 / 135–156 / 140–162; dome days 136–141 overlaps |

Raw outcomes: `P3 {"seeds":1000,"armed":176,"pctArmed":0.176,"maxGe5":24,"pctMaxGe5":0.024,"both":5,"pctFire":0.005,"maxTAll":42}`.

## Not verified at runtime

- A complete 1,460-tick dispatcher season on a firing seed: the live 1 m grid
  costs ~5.5 s per simulated day on this machine (~33 min/year). The firing
  predicate, event replay (P7), impact band (P6) and flowering-window/GDD (P12)
  cover the mechanics the full run would exercise, but a full-season NAV delta
  was not executed.
- The `heat_dome_response` lifecycle driver's own assertion (source shows it
  only sets `shockFrequencyMultiplier: 2`, which the dome ignores).

## Post-remediation verification (2026-12-30)

Targeted checks only (no full-suite, no golden regeneration):

| Command | Result |
|---|---|
| `bun test tests/unit/engine/heat-dome-fixes.test.ts` | 11 pass, 0 fail (36 expect) |
| `bun test tests/unit/engine/events-chains-e.test.ts -t "seeded hot night"` | 1 pass, 0 fail |
| `bun test tests/unit/engine/enh-heat-thresholds.test.ts` | 6 pass, 0 fail |
| `bun test tests/unit/engine/drought-heat-bloom-fixes.test.ts -t "heat-dome\|get_extreme_outlook\|get_climate"` | 3 pass, 0 fail |
| `bun /tmp/probe-sweep1000.ts` (armed years × streak sweep) | `{"seeds":1000,"armed":176,"reached":176,"firingPct":0.176}` |
| `bunx biome check` on touched files | 0 errors (4 pre-existing shadow warnings remain) |

New regression test coverage: `tests/unit/engine/heat-dome-fixes.test.ts`
covers the armed-year spell, duplicate-dome guard, magnitude band, compounding
max, observation/settlement tMax parity, force-majeure eligibility, outlook
schema, `get_climate` extreme pack, `get_field_status` dome context, the
`heat_dome_response` driver and the heat-dome profit lens.
