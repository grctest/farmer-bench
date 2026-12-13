# Stage 10 — Failure modes: no-show, injury, quit, failed review, gate rejection

No-shows are seeded from reliability, injury and resignation remove availability, and every documented rejection is specific and non-destructive. A pending soil test stays on the field when a worker quits.

## Evidence matrix

| Failure | Exact source symbol | Behaviour | Evidence |
|---|---|---|---|
| No-show | `noShowProbFor` (`task-assignments.ts:439-446`) | attendance roll; no hours booked on no-show (`tools/registry/labor.ts:1371`) | source-verified |
| Injury | `rollInjury` (`labor-system.ts:253-323`) | unavailable | source-verified |
| Quit | `resignationRisk` (`crew-morale.ts:13-16`) at morale ≤ 15 (`labor-system.ts:896-924`) | `employed=false`, wages payable kept | source-verified |
| Failed review | `advanceDelegationNight` (`delegation.ts:449-481`) | critical unreviewed fails; withholding | source-verified |
| Sub-skill assignment | `INSUFFICIENT_SKILL` (`task-assignments.ts:920-930`); binding floor (`scheduler/index.ts:335`) | refused | source-verified |
| Vague-instruction overrun | `task-assignments.ts:1054` | 1.5× hours, not a crash | source-verified |
| Ramp capacity shortfall | `scheduler/capacity.ts:373-407` | fewer effective crew hours, visible readout | source-verified |
| Fatigue cap | `workerAvailable` (`labor.ts:465-476`) | `OPERATOR_EXHAUSTED` + `rest_worker` | source-verified |
| Soil test survives quit | record on `field.soilTests` (`field-work.ts:1312`) | persists | source-verified |

## Trace

- Public action: full field-worker day.
- Handler/engine: labour, scheduler, delegation, field work.
- Scheduler/Night: labour Night pass; finance Night for soil credits.
- Persisted state/invariants: `WorkerState`, `taskAssignments`, `field.soilTests`.
- Observation/alert: notices per failure.
- Ledger/NAV: wages, withholding, soil-test fee.
- Evidence: source-verified.

## Findings

- **FW-01 (Medium):** `soil_test`'s `OPERATOR_EXHAUSTED` payload swaps `enablingTool` against its own reason: when the daily shift cap is exceeded it suggests `hire_worker`, and when the worker is unrested or not employed it suggests `set_worker_schedule` (`field-work.ts:1195-1212`).

## Verdict

**Partially functional.** All failure paths are non-destructive, but the soil-test recovery hint is inverted (FW-01).
