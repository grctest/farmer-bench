# Soil-moisture probe (`soil_moisture_probe` installed sensor) — FarmBench individual-entity audit

Audit of the `soil_moisture_probe` installed-sensor entity, re-derived from current source on 2026-12-29 (source-only pass; no fixed-seed dispatcher probe was executed).

## Verdict

**Implemented and verified (2027-01-02)** — every finding in this audit is now enforced in source and covered by runtime regression tests (`tests/unit/entity-readiness/sensor-soil-moisture-probe.test.ts`, 10 passing tests). No finding remains open: the observation publishes a sensor-informed soil-water band instead of exact field moisture, drift re-widens the band after a paid recalibration, coverage acres scale the probe's benefit, `schedule_irrigation` echoes ignored caller depths, `get_sensors` scopes by field and publishes per-focus multipliers, and the sensing invariants bind catalog membership and field existence. The audit-era verdict is preserved below for the evidence trail.

**Original audit verdict (2026-12-29): Partially functional** — the catalog → purchase → install → advice → work order → once-only settlement chain is implemented, exposed and reachable, but the advertised decision value of the probe is defeated in the default run by free exact soil water, and the paid recalibration curve has an unintended permanent-effect exploit.

- **Technical support:** the chain resolves end to end in source (catalog, install, error band, `schedule_irrigation` → `irrigate_field`, once-only water/energy settlement, NAV residual). Gaps are in observation truth, the service curve, the dual sensor seams and unenforced coverage acres.
- **Economic result:** not viable as a decision instrument in a standard (`full` observability) run — the probe's noise reduction cannot change an irrigation decision an agent can already make exactly from `get_observation`, so the 24,000¢ purchase has no expected return. No fixed-seed 365-day economic result was re-probed.

**Post-implementation status:** the truth-leak premise of the original verdict no longer holds — `get_observation`, `get_fields` and `get_field_status` no longer publish free exact field moisture (`get_field_status` keeps its pre-existing paid soil-test verification gate), so the probe's noise reduction now reaches an irrigation decision an agent cannot make exactly for free. Per-finding status, changed symbols, evidence and intentional behaviour changes are recorded in [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2027-01-02).

## Evidence basis

| Parameter | Value |
|---|---|
| Seed | 1 (declared; no runtime evidence claimed) |
| Ruleset | `realism_v1` (`src/farmbench/runner/run-provenance.ts`) |
| Opening scenario | standard opening (`src/farmbench/engine/scenario.ts`), 365-day horizon |
| Observability | `full` (default, `DEFAULT_OBSERVABILITY` in `src/farmbench/runner/run-provenance.ts`) |
| Evidence classes | `source-verified` for every claim; pure-function arithmetic recorded as source-derived; no `runtime-probed` claims |

## Report contents

- [stages.md](stages.md) — stage-by-stage gate summary and evidence matrix
- [stage-1-catalog-identity-acquisition.md](stage-1-catalog-identity-acquisition.md)
- [stage-2-install-binding.md](stage-2-install-binding.md)
- [stage-3-honest-error-band.md](stage-3-honest-error-band.md)
- [stage-4-decision-reach.md](stage-4-decision-reach.md)
- [stage-5-settlement-recurrence.md](stage-5-settlement-recurrence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Headline findings

| ID | Severity | Finding |
|---|---|---|
| SENS-01 | Critical | `get_observation` / `get_field_status` publish exact `soilWaterMm` + `fieldCapacityMm`, so the probe's noise band is bypassed in the default run |
| SENS-02 | High | One 3,500¢ recalibration permanently neutralizes drift (`moistureNoiseMultiplier` floor), while drift alone erases 100% of the benefit by ~day 50 |
| SENS-03 | Medium | Two divergent sensor seams (`info.sensors` vs `state.sensors`): drift is invisible to scouting/advice/strip-trials and to `get_sensors` |
| SENS-04 | Medium | `coverageAcres` (60) is published but never enforced: a 200-acre field gets the full 0.62 multiplier |
| SENS-05 | Medium | `schedule_irrigation` schema advertises `mm`/`soilMoistureMm` but the handler ignores them (no `ignoredArgs` echo) |
| SENS-06 | Low | `get_sensors` description promises a per-focus noise multiplier the payload never returns; it also ignores the `field_id` arg in its schema |
| SENS-07 | Low | `buy_sensor` exported schema omits `fieldId` / `sensor` aliases the handler accepts; `assertSensors` does not assert field existence or catalog membership |

## Resolved in current source (not re-reported as open)

- SM-01: `publishedSensorNoiseMultiplier` is consumed at `src/farmbench/engine/sensor-irrigation.ts:241`.
- SMP-01: expired probes are filtered by `sensorLive` → `sensorExpired` before the band is computed.
- SMP-02: drift reaches the band through `serviceNoise` in `moistureNoiseMultiplier`.
- SMP-03: `buy_sensor` now refuses `quantity > 1` with `DUPLICATE_SENSOR` in addition to `duplicateActiveSensor`.
