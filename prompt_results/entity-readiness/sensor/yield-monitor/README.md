# Yield monitor (`yield_monitor` installed sensor) — FarmBench individual-entity audit

Audit of the `yield_monitor` installed-sensor entity, re-derived from current source on 2026-12-29 (source-only pass; no fixed-seed dispatcher probe was executed).

## Verdict

**Fully functional** — every finding from the 2026-12-29 audit is now implemented and verified (see [findings-and-fixes.md](findings-and-fixes.md) "Implementation status", updated 2027-01-02).

- **Technical support:** the catalog → purchase → field-bound install → published-noise → per-pass yield observation / strip-trial decision → once-only NAV settlement chain is live, exposed and reachable. The advertised per-pass yield observation now exists (`get_field_harvest_outlook.yieldObservation`, band narrowed by the `yield_monitor`), `coverageAcres` bounds the benefit, the bundled sensor catalog matches `SENSOR_CATALOG`, moisture scouting uses one sensor-kind authority, expired records prune nightly, `get_sensors` publishes the per-focus noise it advertises, and the lower-severity helper/schema/residual drift is fixed.
- **Economic result:** not re-probed end-to-end. Source-verified: the monitor costs 42,000¢ and 2 owner-hours (0.42% of the 10,000,000¢ opening cash), is carried at full catalog cost in NAV while live (purchase is NAV-neutral), narrows the per-pass yield observation band from 10% to 6%, and cuts strip-trial plot error to 60% (80% CI half-width ~0.60×).

*Original 2026-12-29 audit snapshot (pre-remediation, kept for provenance):* **Partially functional** — the catalog → purchase → field-bound install → published-noise → strip-trial decision → once-only NAV settlement chain was live, exposed and reachable, but the advertised "per-pass yield observations" did not exist: no harvest-yield, field-yield or per-pass read consumed the monitor, and its only real effects were strip-trial noise, pest/weed/stand scouting noise and stand scouting visits, plus ancillary scope/catalog drift.

- **Technical support (original):** the acquisition, field binding, duplicate guard, published noise multiplier, strip-trial noise coupling, persistence and NAV residual all resolved in source. Remaining gaps were the missing per-pass yield observation, a moisture-focus authority disagreement, unenforced `coverageAcres` scope, a contradictory bundled catalog and lower-severity helper/schema drift (below).
- **Economic result (original):** not re-probed. Source-only: the monitor costs 42,000¢ and 2 owner-hours, is carried at full catalog cost in NAV while live (purchase is NAV-neutral), and cuts strip-trial plot error to 60% (80% CI half-width ~0.60×). No fixed-seed 365-day economic result was established.

## Evidence basis

| Parameter | Value |
|---|---|
| Seed | 1 (declared; no runtime evidence claimed) |
| Ruleset | `realism_v1` |
| Opening scenario | standard opening (`src/farmbench/engine/scenario.ts`), 365-day horizon |
| Observability | `full` (default) |
| Evidence classes | `source-verified` for every material claim; arithmetic is source-derived; no `runtime-probed` claims |

## Report contents

- [stages.md](stages.md) — stage-by-stage gate summary and evidence matrix
- [stage-1-catalog-acquisition.md](stage-1-catalog-acquisition.md)
- [stage-2-install-binding.md](stage-2-install-binding.md)
- [stage-3-honest-observation.md](stage-3-honest-observation.md)
- [stage-4-decision-reach.md](stage-4-decision-reach.md)
- [stage-5-settlement-recurrence.md](stage-5-settlement-recurrence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Headline findings

| ID | Severity | Finding |
|---|---|---|
| YM-01 | High | The catalog advertises "Per-pass yield and stand observations", but no per-pass yield observation exists and no harvest-yield read consumes the monitor; its noise multiplier reaches only strip trials and pest/weed/stand scouting |
| YM-02 | Medium | `scout_field_visit` inlines its own moisture sensor-kind list and drops `field_sensor`, disagreeing with `sensorKindsForFocus('moisture')` |
| YM-05 | Medium | The bundled sensor catalog (`src/farmbench/catalog/data/sensors/sensors.json`) contradicts `SENSOR_CATALOG` for `yield_monitor`: 220,000¢ vs 42,000¢, farm-wide (`coverage_acres: 0`) vs 120-acre field device, 1 vs 2 install days/hours |
| YM-07 | Medium | Catalogued `coverageAcres: 120` is displayed and stored but never enforced; a monitor attached to a field of any size receives its full 0.6 multiplier |
| YM-06 | Low | Expired sensor records are never pruned while `assertSensors` caps the array at 400, so a long multi-year run can accumulate historical records and trip the invariant |
| YM-08 | Low | `get_sensors` advertises a per-focus observation-noise multiplier it never returns; `residualBySensorId` is keyed by install id and reports full catalog cost, not a residual |
| YM-09 | Low | Handler/schema alias drift: the handler reads `sensor`/`sensor_id` that the observe validation schema rejects, and accepts `field` that is not in the exported schema |
| YM-10 | Low | `sensorResidualCents` maps by kind (`field_sensor → rain_gauge`, 18,000¢), and is only a fallback because `sensorCapitalCents` re-derives from `SENSOR_CATALOG` by `sensorId` |
| YM-11 | Low | `lat.md/tool-plumbing.md` still says `buy_sensor` "limits quantity to 1-10", but the handler now rejects `quantity > 1` with `DUPLICATE_SENSOR` |
| YM-12 | Low | The observation `info.sensorCoverage.sensors` and `installedCount` include expired sensors, unlike `get_sensors` / `get_info_network` |

## Resolved in current source (not re-reported as open)

- **YM-03 (resolved):** `quantity > 1` is now rejected by the duplicate guard (`src/farmbench/tools/registry/info-economy.ts:339-358`), so a multi-unit order cannot bypass the one-per-scope rule.
- **YM-04 (resolved):** the `MAX_SENSORS` check uses `activeSensors(...)` (`info-economy.ts:336`, `:360`), so expired hardware no longer counts against the 40-device cap. The residual never-pruned array risk is tracked separately as YM-06.
- **RESOLVED-S1/S2/S3 hold:** `stripTrialEstimate` publishes noisy plot means and 80% bands (`src/farmbench/engine/strip-trials.ts:173-236`), never the internal `trueYieldA`/`trueYieldB` draws (`:463-464`).
- **Shared noise authority:** `publishedSensorNoiseMultiplier` (`info-sensors.ts:101`) is consumed by `moistureNoiseMultiplier` (`sensor-irrigation.ts:241`) and by recalibration recovery (`:379`).
- **NAV neutrality:** `sensorResidualCents('yield_monitor')` returns 42,000¢ = catalog purchase cost and `sensorCapitalCents` (`scoring.ts:389-406`) adds catalog cost only while live, so buying cannot mint NAV.

## Post-implementation status (2027-01-02)

All ten open findings are implemented and verified; see
[findings-and-fixes.md](findings-and-fixes.md) "Implementation status" for
files, symbols, tests and the intentional behavior changes.

| ID | Severity | Status |
|---|---|---|
| YM-01 | High | Implemented and verified — `observeFieldYieldPerAcre` published via `get_field_harvest_outlook.yieldObservation`; monitor narrows band 10% → 6% |
| YM-02 | Medium | Implemented and verified — `scout_field_visit` uses `scoutingSensorMultiplier` |
| YM-05 | Medium | Implemented and verified — bundled `sensors.json` reconciled with `SENSOR_CATALOG` and parity-tested |
| YM-07 | Medium | Implemented and verified — `coverageAcres` scales the field device's noise cut |
| YM-06 | Low | Implemented and verified — expired records pruned nightly in `advanceSensorDriftNight` |
| YM-08 | Low | Implemented and verified — `get_sensors` returns `noiseByFocus` and `residualBySensorId` keyed by `sensorId` |
| YM-09 | Low | Implemented and verified — `sensor`/`field` aliases declared in the fallback schema; `sensor_id` normalises |
| YM-10 | Low | Implemented and verified — unknown catalog id values at 0, not a sibling price |
| YM-11 | Low | Implemented and verified — `lat.md/tool-plumbing.md` states the one-unit rule |
| YM-12 | Low | Implemented and verified — observation `sensorCoverage` filters with `activeSensors` |

Verification: `bun test tests/unit/entity-readiness/sensor-yield-monitor.test.ts`
(8 pass, 0 fail); `bunx biome check` on the touched files is clean.
