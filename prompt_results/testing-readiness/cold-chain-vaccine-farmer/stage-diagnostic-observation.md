# Stage: diagnostic truth and observation

Compares what `runHealthDiagnostic` knows with what is persisted and what the agent can read back.

## Evidence matrix

| Stage gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Yes | `run_herd_diagnostic`, `get_herd_health_status` (`herd-health.ts:54-164`). | source-verified |
| Reachable | Yes | Registered tools (`registry.ts:737-739`). | source-verified |
| Executed | Yes | Handler calls `runHealthDiagnostic` (`herd-health.ts:96-109`). | source-verified |
| Effective | Partial | Immediate response carries `vaccineEfficacy`/`vaccineEffective` (`herd-health-programme.ts:346-347`, `403-411`), but they are not persisted. | source-verified |
| Observable / recoverable | No | `get_herd_health_status` returns only `tasks`, `due`, `coveragePct` (`herd-health.ts:156-161`). | source-verified |
| Settled / durable | Partial | Only `result` is stored; `result` is an independent draw (`herd-health-programme.ts:270-281`). | source-verified |
| Repeatable / economical | Yes | Deterministic per seed/day/phase. | source-verified |

## Trace

- **runHealthDiagnostic:** computes `efficacy` and `effective`, returns them in `data` (`herd-health-programme.ts:346-347`, `410`). It passes `efficacy` into `vaccinateHerd` so a written record carries it.
- **Persisted task record:** `updated` stores `result`, where for a non-diagnostic task `result = draw < 0.85 ? 1 : 0` (`herd-health-programme.ts:270-281`). `draw` is a **different** uniform phase from `coldChainRoll` (`herd-health-programme.ts:263-269` vs `334-345`).
- **Status readout:** `get_herd_health_status` returns the stored task list and `healthProgrammeCoverage` (`herd-health.ts:156-161`; `herd-health-programme.ts:488-499`). `healthProgrammeCoverage` counts a task `complete` and in date, so it counts an ineffective vaccination as coverage.
- **Invariant:** `assertHerdWorkState` validates fridge bounds only (`invariants-extra.ts:949-955`); nothing ties programme completion or coverage to a vaccination record.

## Result

`runHealthDiagnostic` does report the degraded coverage correctly at call time. But the durable record (`result`) and the status readout can state success after a failed cold-chain roll, and `healthProgrammeCoverage` reports the task as covered. This is an observability/truth gap, recorded as finding CCV-1 (Medium). It does not create a free disease-coverage flag, because disease risk reads `vaccinationCoverageFor` from real records.
