# Yield monitor (`yield_monitor` installed sensor) — FarmBench individual-entity audit

Audit of the `yield_monitor` installed-sensor entity, re-derived from current source on 2026-12-29 (source-only pass; no fixed-seed dispatcher probe was executed).

## Verdict

**Partially functional** — the catalog → purchase → field-bound install → published-noise → strip-trial decision → once-only NAV settlement chain is live, exposed and reachable, but the advertised "per-pass yield observations" do not exist: no harvest-yield, field-yield or per-pass read consumes the monitor, and its only real effects are strip-trial noise, pest/weed/stand scouting noise and stand scouting visits, plus ancillary scope/catalog drift.

- **Technical support:** the acquisition, field binding, duplicate guard, published noise multiplier, strip-trial noise coupling, persistence and NAV residual all resolve in current source. Remaining gaps are the missing per-pass yield observation, a moisture-focus authority disagreement, unenforced `coverageAcres` scope, a contradictory bundled catalog and lower-severity helper/schema drift (below).
- **Economic result:** not re-probed. Source-only: the monitor costs 42,000¢ and 2 owner-hours (0.42% of the 10,000,000¢ opening cash), is carried at full catalog cost in NAV while live (purchase is NAV-neutral), and cuts strip-trial plot error to 60% (80% CI half-width ~0.60×). No fixed-seed 365-day economic result was established.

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
