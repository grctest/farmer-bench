# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree. Evidence classes: `source-verified` (file/symbol/doc read) and `runtime-probed` (fixed-seed in-memory `createRun` → `createSession` → `invokeTool`; no live model provider).

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Runtime probed |
|---|---|---|---|---|
| `src/farmbench/engine/task-assignments.ts#planChore` | yes | yes (line 897) | yes | yes (via `assign_task`) |
| `src/farmbench/engine/workforce.ts#setSpendLimit` | yes | yes (line 1029) | yes | yes (via `manage_workforce`) |
| `src/farmbench/engine/workforce.ts#withinSpendAuthority` | yes | yes (line 1125) | yes | yes (direct call) |
| `src/farmbench/engine/delegation.ts#delegateWorkOrder` | yes | yes (line 845) | yes | yes (via `delegate_work_order`) |
| `src/farmbench/engine/scheduler/capacity.ts#schedulableCrewSlots` | yes | yes (line 779) | yes | yes (direct call) |
| `src/farmbench/engine/workforce.ts#dutyHoursReservedForState` | yes | yes (line 1084) | yes | yes (direct call + `get_action_capacity`) |
| `src/farmbench/engine/scheduler/capacity.ts#overheadReserveHoursForState` | yes | yes (line 527) | yes | yes (direct call) |
| `src/farmbench/engine/scheduler/capacity.ts#crewSlotsAfterReserves` | yes | yes (line 764) | yes | yes (direct call) |
| `src/farmbench/engine/workforce.ts#setStandingDuty` | yes | yes (line 412) | yes | yes (via `manage_workforce`) |
| `src/farmbench/engine/state/foundation-seams.ts#TASK_KINDS` | yes | yes (line 80) | yes | yes (indirect through `assign_task`) |
| `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS` | yes | yes (line 71) | yes | yes |

## Source files cited

- `src/farmbench/engine/task-assignments.ts` — present
- `src/farmbench/engine/workforce.ts` — present
- `src/farmbench/engine/delegation.ts` — present
- `src/farmbench/engine/scheduler/capacity.ts` — present
- `src/farmbench/engine/scheduler/index.ts` — present
- `src/farmbench/engine/state/foundation-seams.ts` — present
- `src/farmbench/tools/registry/labor.ts` — present
- `src/farmbench/tools/registry/workforce.ts` — present
- `src/farmbench/tools/registry/delegation.ts` — present
- `src/farmbench/tools/registry/scheduler.ts` — present
- `src/farmbench/tools/tool-codes.ts` — present
- `src/farmbench/tools/registry/labor-performance.ts` — present (inspected `set_autonomy_policy`)

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/scheduler.md#Standing night automations` | yes |
| `lat.md/scheduler.md#Capacity` | yes |
| `lat.md/scheduler.md#Work orders` | yes |
| `lat.md/community-welfare.md#Owner work capacity` | yes |
| `lat.md/tool-domains.md#Work-order tools` | yes |
| `lat.md/error-model.md#Validation boundaries` | yes |
| `README.md` (root) | yes |

## Runtime probes executed (fixed seed `1`, in-memory)

| Probe | Result |
|---|---|
| Chore vs field op: `assign_task(kind: harvest)` | `UNKNOWN_TASK`; state hash unchanged; no work order |
| Chore vs field op: `assign_task(kind: spray, uncertified)` | `OPERATOR_NOT_QUALIFIED`; required certs listed |
| Chore ticket: `assign_task(kind: fence_patrol)` | `OK`; task ticket + chore hours 6; no work order; field unchanged |
| Certified spray / harvest-support chore tickets | `OK` tickets only; 0 work orders; field/crop unchanged |
| Standing duty small roster (`feed`, 2 hands, interval 1) | `dutyHoursReserved=1`, `availableCrewHours=17.16`, `schedulableCrew=3` |
| Standing duty oversubscribed (200× same hand) | `dutyHoursReserved=201`, reserve `203.36`, `availableCrewHours=0`, `schedulableCrew=0` |
| `schedulableCrewSlots(3, 203.36)` direct | returns `2` (ignores reserve magnitude; F3) |
| `setSpendLimit(1e9)` | `AUTHORITY_EXCEEDED`; no seam mutation |
| `setSpendLimit(100)` + 40-acre till order + delegate | `APPROVAL_REQUIRED`; state hash, NAV and ledger unchanged |
| `setSpendLimit(10,000,000)` + delegate | `OK`; order `queued`, `operatorId=W-1`, `progressPct=0` |
| Delegate with **unset** spend limit (77,000¢ job) | `OK` (F1: unset means unlimited) |
| Zero-capacity delegation + 3 phase advances | order stays `queued`, `progressPct=0`, field unchanged |
| Recovery after `APPROVAL_REQUIRED` | hash/seam/notices unchanged; `get_work_orders` and `manage_workforce` return `OK`; invariants valid |

## Test suite cross-check

`bun test tests/unit/engine/task-assignments.test.ts tests/unit/engine/workforce.test.ts tests/unit/engine/foreman-delegation-scope.test.ts` → **31 pass, 0 fail** (135 expectations).

## Summary

- Anchors checked: 11
- Missing anchors: 0
- Runtime probes: 14 (all seed 1)
- lat.md references unresolved: 0
- Production files modified: 0
