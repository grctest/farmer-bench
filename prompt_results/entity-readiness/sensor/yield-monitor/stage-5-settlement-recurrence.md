# Stage 5 — Settlement and recurrence

## Scope

Purchase posts one cash expense, the monitor's residual reaches NAV once, and the device persists through the tick and year boundary without affecting the canonical yield truth.

## Gate result

| Gate | Result | Basis (evidence class) |
|---|---|---|
| Exposed | **PASS** | `buy_sensor` posts the debit synchronously; `get_sensors` and `get_info_network` expose the device; scoring's `sensors` NAV bucket is published via `computeNav`/`scoreFarmRun` (`info-economy.ts:393-410`; `scoring.ts:389-406`, `:915-916`) (`source-verified`). |
| Reachable | **PASS** | Cash checked before any mutation (`info-economy.ts:367-378`); purchase is NAV-neutral, so the ledger and NAV cannot go negative on a sensor purchase alone (`source-verified`). |
| Executed | **PASS** | One `postLedgerEntry` pair (`equipment` debit, `cash` credit) inside `payCash`; `state.finance.cashCents` is recomputed from the ledger (`info-common.ts:55-84`); both sensor seams appended once (`info-economy.ts:399-410`) (`source-verified`). |
| Effective | **PASS** | `sensorCapitalCents` adds `definition.costCents` (42,000¢) while `compareInfoDates(current, expires) <= 0`, and 0 after expiry (`scoring.ts:389-406`); the purchase therefore changes cash −42,000 and sensors +42,000 → NAV delta 0 (`source-derived`; asserted by `tests/unit/tools/information-economy.test.ts:64-87`) (`committed-artifact`). |
| Observable / recoverable | **PASS** | `get_sensors` returns `residualBySensorId` (full catalog cost) and `expired`; `get_observation`/`get_info_network` publish the installed sensor. Failure codes return the original state (`source-verified`). |
| Settled / durable | **PASS** | Sensors persist in both `infoNetwork.sensors` and `state.sensors`; no rollover, tick or Night step clears them; expiry is date-derived (`activeSensors`, `sensorExpired`, `sensorCapitalCents` agree on the inclusive boundary) (`info-sensors.ts:174-187`; `sensor-irrigation.ts:175-190`; `scoring.ts:389-406`) (`source-verified`). |
| Repeatable / economical | **PASS (with Low durability gap)** | A second monitor on another field is accepted; same-field duplicate rejected; an expired monitor can be replaced. Purchase is affordable (42,000¢ of 10,000,000¢ cash). Expired records are never pruned (YM-06) (`source-verified`). |

## Canonical yield truth isolation

| Truth path | Reads sensors? | Evidence |
|---|---|---|
| `yieldPotential` (`engine/yield.ts`) | no | `source-verified` (no sensor import) |
| `harvestedYield` / `applyHarvestCompletion` (`crop-completion-harvest.ts`) | no | `source-verified` |
| `harvestExplainView` (`observe-views.ts`) | no | `source-verified` |
| `harvestSummaries` (`harvest-summary.ts`) | no | `source-verified` |
| `stripTrialEstimate` (decision input) | yes, via persisted trial `noiseMultiplier` | `strip-trials.ts:465` (no truth leak) |

So the monitor cannot change sold bushels, grade, revenue or scoring beyond its own NAV residual.

## End-to-end trace

| Step | Detail | Symbol / location | Evidence |
|---|---|---|---|
| Public tool + schema | `buy_sensor` (`sensorId`, `field_id`) | `info-economy.ts:273-426` | source-verified |
| Availability | Always offered; cash and owner-hours gates | `registry.ts:1092-1150`; `info-economy.ts:367-383` | source-verified |
| Validation / normalization | Per-domain closed schema; caller price rejected/ignored | `tool-validation.ts:252-330` | source-verified |
| Handler | `payCash(..., 'Sensor purchase: yield_monitor', 'equipment')`; append to both seams | `info-economy.ts:393-410` | source-verified |
| Engine mutation | Ledger pair + cash recompute + owner hours | `info-common.ts:55-84` | source-verified |
| Scheduler / Night | None required; sensors do not expire in a 365-day run (lifetime 3,650 days) | `info-sensors.ts:157-168` | source-verified |
| Persisted state | `extendedSystems.infoNetwork.sensors[]`, `state.sensors[]`, `expires*`, `accuracy: 0.4` mirror (`1 - 0.6`) | `info-records.ts:28-56`; `invariants-sensing-marketing-water.ts:86-116` | source-verified |
| Observation / alert | `get_sensors` active/expired + residual; `get_info_network`; `get_observation.info.sensorCoverage` | `info-economy.ts:442-461`, `:144-170`; `observe.ts:5680-5700` | source-verified |
| Ledger / NAV | `equipment` +42,000 / `cash` −42,000; `sensorCapitalCents` +42,000 until expiry | `scoring.ts:389-406`, `:916` | source-verified |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| One cash expense of 42,000¢ per purchase | source-verified | `info-economy.ts:367,393-398`; `info-common.ts:55-84` |
| Residual equals catalog cost while live; 0 after expiry | source-verified | `scoring.ts:389-406` |
| NAV delta of a purchase ≤ 0 (never mints) | committed-artifact | `tests/unit/tools/information-economy.test.ts:64-87` |
| Monitor persists across tick/year (no clearing/pruning) | source-verified | no writer deletes `infoNetwork.sensors`; `activeSensors` is date-derived |
| Canonical yield/harvest ignores sensors | source-verified | `crop-completion-harvest.ts`, `yield.ts` no sensor import |
| Expired records accumulate without prune; invariant ceiling 400 | source-verified | `invariants-sensing-marketing-water.ts:68,88`; YM-06 |

## Findings in this stage

- **YM-06 (Low):** no expired-sensor pruning; array ceiling 400 can be reached in long runs.
- **YM-10 (Low):** `sensorResidualCents` is a kind-keyed fallback duplicating the scoring lookup.

## Stage verdict

**Fully functional (source-verified)** for settlement, NAV neutrality and persistence; durability is sound at the 365-day horizon and degrades only over multi-year record accumulation.
