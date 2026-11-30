# Stage 9 — Field-worker duties and engine interactions

Scope: verify crop work orders, scouting, irrigation and `soil_test` reach real state with 1–3 day latency. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Crop work orders | `fieldWorkToolEntries`, scheduler gate | source-verified | crop/soil state via agronomy |
| Scouting/irrigation | field chore handlers, `land-water` state | source-verified | real state changes |
| Soil test latency | `soilTestTurnaroundDays` (`soil-test.ts:318`) 1–3 business days; `availableAt` (`:399-420`); `soilTestResultAvailable` (`:440-451`) | source-verified | pre-generated record, read-gate (FW-06) |
| Observation | `crewPayRampProjection` (`observe-alerts.ts:2201-2212`), available tests filtered | source-verified | ramp published; pending latency not distinct |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `soil_test` (`tools/registry/field-work.ts`), crop work-order tools |
| Registration / availability | field-work/scheduler registries |
| Handler | record written with `availableAt`; read gated by `soilTestResultAvailable` |
| Engine mutation | crop/soil state changes via normal engines |
| Scheduler/Night caller | crop settlement Night passes |
| Persisted state / invariants | `runTick`, `assertStateInvariants` |
| Observation / alert | ramp day visible; soil result hidden until `availableAt` |
| Ledger/NAV settlement | soil-test fee charged; nitrate credit via settlement when available |
| Evidence class | source-verified (no runtime probe) |

## Findings

FW-06 (Medium, partially fixed). See `findings-and-fixes.md`.

## Regression scenarios

- Positive: soil test result read before `availableAt` is hidden; after it is visible.
- Negative: no Night pass invents a result before `availableAt`.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `FW-06`. No runtime provider or full suite was run.
