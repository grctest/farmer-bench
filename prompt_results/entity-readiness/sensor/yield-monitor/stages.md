# Stage summary and evidence matrix

Audit of the `yield_monitor` installed-sensor entity, re-derived from current source on 2026-12-29 (source-only; no fixed-seed dispatcher probe). Seed 1, `realism_v1`, standard opening, 365-day horizon, `full` observability.

## Stage gates

| Stage | Exposed | Reachable | Executed | Effective | Observable / recoverable | Settled / durable | Repeatable / economical | Stage verdict |
|---|---|---|---|---|---|---|---|---|
| 1. Catalog identity and acquisition | PASS (Low drift) | PASS | PASS | PASS | PASS (Low drift) | PASS | PARTIAL | Fully functional (source-verified) |
| 2. Install and binding | PASS | PASS | PASS | PARTIAL (`coverageAcres` dead) | PASS | PASS | PASS | Fully functional for binding; Partially functional for scope |
| 3. Honest observation | PARTIAL (no per-focus readout) | PASS | PASS | PARTIAL (no per-pass yield observation; moisture facet gap) | PASS (Low drift) | PASS | N/A | Partially functional |
| 4. Decision reach | PASS | PASS | PASS | PASS via strip trials; PARTIAL overall | PASS | PASS | PARTIAL | Partially functional |
| 5. Settlement and recurrence | PASS | PASS | PASS | PASS | PASS | PASS | PASS (Low durability gap) | Fully functional |

## Evidence-class index

| Stage | Source-verified anchors | Committed-artifact | Runtime-probed |
|---|---|---|---|
| 1 | `info-sensors.ts:59-70,126-171`; `info-economy.ts:273-465`; `registry.ts:146,449` | `information-economy.test.ts:64-87` | none |
| 2 | `info-sensors.ts:135-200`; `info-economy.ts:305-410`; `invariants-sensing-marketing-water.ts:86-116` | none | none |
| 3 | `info-sensors.ts:203-284`; `info-economy.ts:760-768,1061-1072`; `strip-trials.ts:441-532` | none | none |
| 4 | `strip-trials.ts:173-395`; `info-economy.ts:944-1174`; `field-work.ts:857`; `finance-system.ts:187` | none | none |
| 5 | `info-common.ts:55-84`; `scoring.ts:389-406,916`; `info-records.ts:28-56` | `information-economy.test.ts:64-87` | none |

## Verdict summary

- **Overall:** Partially functional (source-only).
- **Technical support:** acquisition, binding, honest-noise pricing, strip-trial decision reach, NAV neutrality and persistence resolve; the advertised per-pass yield observation is absent and several scope/catalog/helper drifts remain.
- **Economic result:** not re-probed; source arithmetic shows 42,000¢ + 2 h, NAV-neutral, ~40% narrower strip-trial CI. No fixed-seed 365-day economic result was established.

## Finding index

| ID | Severity | Stage | Summary |
|---|---|---|---|
| YM-01 | High | 3, 4 | Advertised per-pass yield observations do not exist |
| YM-02 | Medium | 3, 4 | `scout_field_visit` moisture kinds disagree with `sensorKindsForFocus` |
| YM-05 | Medium | 1 | Bundled catalog price/scope contradicts `SENSOR_CATALOG` |
| YM-07 | Medium | 2 | `coverageAcres` never enforced |
| YM-06 | Low | 2, 5 | Expired sensor records never pruned (400 ceiling) |
| YM-08 | Low | 1, 3 | `get_sensors` metadata drift |
| YM-09 | Low | 1 | Handler/schema alias drift |
| YM-10 | Low | 5 | `sensorResidualCents` kind-mapped fallback |
| YM-11 | Low | 1 | Stale `lat.md` quantity 1-10 claim |
| YM-12 | Low | 3 | Observation `sensorCoverage` includes expired sensors |
