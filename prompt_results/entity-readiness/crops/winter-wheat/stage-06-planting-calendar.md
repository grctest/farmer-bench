# Stage 6 - Planting calendar: right, too early, too late

## Stage question

Are the Aug 25 - Oct 5 window, Sep 1 - 20 optimum and day-290 final planting day applied to winter wheat; do the planting-date slopes, calibrated tiers, soil-temperature gate and final-planting coverage/void factor actually run; is a replant a real new stand; and is the autumn-plant-to-next-summer-harvest span representable across the Day-365 boundary?

## Gate verdicts

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | Pass | `plant_field` publishes `plantingWindow`, `finalPlantingDay`, `requiredHorizonDays`, `horizonDays`, `harvestYearOffset`, `requiresMultiYear` (`src/farmbench/tools/registry-work-order-planting.ts:1663-1680`). |
| Reachable | Pass | Planting in Aug-Oct requires waiting from the March 1 opening; no hidden prerequisite. |
| Executed | Partial | Whole-field completion prices the date curve and final-planting coverage; zone commit prices only the date slope. |
| Effective | Partial | Late planting lowers fitness and voids coverage on the whole-field path. The day-290 void factor is never applied on the zoned path. |
| Observable & recoverable | Pass | Window/deadline views and warnings (`outside_catalog_window`, `past_final_planting`, `cold_seedbed`); queued orders recoverable. |
| Settled & durable | Pass | Planting date/year persist on the stand and survive the year boundary. |
| Repeatable & economical | Partial | The span is representable only in a 730-day (two-year) run; the default horizon is 365 (WW-01). |

## Evidence matrix

| Claim | Exact source | Class | Verdict |
|---|---|---|---|
| Planting window Aug 25 - Oct 5 | `src/farmbench/catalog/data/crops/winter_wheat.json` `planting.window`; run days 178-219 via `src/farmbench/core/calendar.ts#runDayFromCalendarDate` | source-verified | Confirmed |
| Optimum Sep 1 - 20 | `winter_wheat.json` `planting.optimal_window`; run days 185-204 | source-verified | Confirmed |
| Final planting day 290 | `src/farmbench/engine/timing-curves.ts:957` (`NON_RMA_FINAL_PLANTING_DAYS`), `981-1003` (`FINAL_PLANTING_DAYS`, `finalPlantingDayForCrop`) | source-verified | Confirmed |
| Legacy slopes are autumn-optimal | `src/farmbench/engine/timing-curves.ts:59-63` (`optimalDay: 253`, 0.002 early / 0.005 late, 4 C gate) | source-verified | Confirmed |
| Calibrated tiers | `src/farmbench/engine/timing-curves.ts:381-393` (optimum 244-263; -0.5%/day 264-275; -1%/day from 276) | source-verified | Confirmed |
| `plantingDateYieldFactor` | `src/farmbench/engine/timing-curves.ts:173-...`; consumed whole-field at `src/farmbench/engine/crop-completion.ts:831`, zone at `src/farmbench/engine/crop-zones.ts:480` | source-verified | Confirmed |
| `calibratedPlantingYieldFactor` | `src/farmbench/engine/timing-curves.ts:437-455`; consumed at `crop-completion.ts:829-831` | source-verified | Whole-field only |
| `soilTemperatureGate` | `src/farmbench/engine/timing-curves.ts:212-...`; zone gate `src/farmbench/engine/crop-zones.ts:362`; whole-field seedbed assessment `registry-work-order-planting.ts:155-167` | source-verified | Confirmed (warn-only unless zero quality) |
| `finalPlantingCoverage` and 0.7 void factor | `src/farmbench/engine/timing-curves.ts:1019-1032`; consumed at `src/farmbench/engine/crop-completion.ts:836-841` | source-verified | Whole-field only |
| Zone path applies final-planting void factor | `src/farmbench/engine/crop-zone-commit.ts:217-430` - no `finalPlantingCoverage` call | source-verified | **Absent (WW-H06)** |
| Public tools reject caller final-planting override | `src/farmbench/tools/registry-work-order-planting.ts:1729-1740` | source-verified | Confirmed |
| Replant creates a new stand | `plant_field` `replant` flag; `src/farmbench/engine/crop-completion.ts:760-780` (`replanting`), `src/farmbench/engine/crop-zones.ts#replantZone` | source-verified | Confirmed |
| Winter wheat has a replant trigger | No `winter_wheat` in `REPLANT_TRIGGERS` (`timing-curves.ts:522-580`) | source-verified | Absent (WW-M06) |
| Insurance prevented-planting path uses day 290 | `finalPlantingDayForCrop('winter_wheat') = 290`, but `RMA_CROP_PROFILES` has no winter wheat (`src/farmbench/engine/calibrated-finance.ts:134-210`), and `enroll_insurance` refuses unsupported crops (`src/farmbench/tools/registry/insurance.ts:241-248`) | source-verified | **Unreachable (WW-H01)** |
| Harvest span is schedulable across Day 365 in a long run | Harvest window absolute days 492-507 (`src/farmbench/tools/registry-work-order-harvest.ts:332-370`); 730-day requirement published (`src/farmbench/engine/run-config.ts:103-115`); `--days`/`--years` accept 730 (`src/farmbench/season/cli.ts:583`, `src/farmbench/cli/commands/run.ts:196-220`) | source-verified | Representable when the operator chooses 730 |
| Default horizon is one year | `src/farmbench/season/manager.ts:9` (`SEASON_HORIZON_DAYS = DAYS_PER_CROP_YEAR`); `--years` default 1 (`src/farmbench/cli/commands/run.ts:196`) | source-verified | **WW-01** |
| Committed 730-day boundary artifact | `docs/reference/consequence-wheat-730d-baseline.json`; replay `tests/unit/wheat-730d-replay.test.ts` | committed-artifact | Documents the guard and once-only settlement; not re-probed |

## End-to-end trace

1. Public tool: `plant_field` (`src/farmbench/tools/registry/field-work.ts:273`).
2. Schema/registration/availability: required `field_id`, `crop`, `seed_units` (`registry.ts:284-296`); zone scope optional.
3. Handler: `createPlantWorkOrder` -> whole-field (`registry-work-order-planting.ts:1230+`) or zoned (`1704+`, dispatched at `745`).
4. Engine mutation: `applyPlantCompletion` writes the stand with `plantingFitness`, `populationFactor`, `yieldPotentialPerAcre`, valuation (`crop-completion.ts:760-1160`); zone commit writes per-zone stands (`crop-zones.ts:504-545`).
5. Scheduler/Night: order activation binds machine/operator; seed inventory consumed; agronomy advances the stand.
6. Observation: window/deadline warnings and the horizon disclosure.
7. Ledger/NAV: seed expense posts once (`markPlantingSeedSettled`), stand enters growing NAV.
8. Invariants: stand date/population checks (`invariants.ts:959-1030`).

## Source-verified specifics

- Both the catalog optimum and the calibrated curve agree on a September optimum; the legacy slope midpoint (day 253) is Sep 10.
- Post-window planting stays legal (free will) but takes the late slope and, on the whole-field path, the 0.7 uninsured factor after day 290.
- `get_crop_guide` publishes `harvestHorizon` with `requiresMultiYear: true` and enabling tool `season --days 730` (`observability.ts:1852-1866`).

## Gaps

- The default one-year season cannot complete an autumn-planted winter wheat crop; a two-year horizon is advertised but not the default (WW-01).
- Winter wheat cannot be insured, so the day-290 prevented-planting path is unreachable (WW-H01).
- The final-planting void factor is skipped on zoned fields (WW-H06).
- No wheat replant trigger, so replant advice never fires on thin stands (WW-M06).
