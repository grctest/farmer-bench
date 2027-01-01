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

## Implementation verification (2026-12-30)

Re-verified the six findings against the current tree and added regression tests. Fixes were present at verification time; tests added/replaced in the two test files below.

### Commands and results

| Command | Result |
|---|---|
| `bun test tests/unit/engine/task-assignments.test.ts` | 17 pass, 0 fail (78 expect) |
| `bun test tests/unit/engine/workforce.test.ts` | 16 pass, 0 fail (96 expect) |
| `bunx biome check tests/unit/engine/task-assignments.test.ts tests/unit/engine/workforce.test.ts` | clean (0 errors) |

### Regression coverage added

| Finding | Test |
|---|---|
| F1 | `tests/unit/engine/workforce.test.ts` → `an unset spend limit refuses delegation fail-closed with an actionable payload`; existing `spend limit returns APPROVAL_REQUIRED for a larger delegated order` asserts unset seam is false |
| F2 | `tests/unit/engine/workforce.test.ts` → `the delegation tool maps APPROVAL_REQUIRED to the manage_workforce remedy` |
| F3 | `tests/unit/engine/task-assignments.test.ts` → `the reserve is never zero by default and subtracts from the shared hour budget` |
| F4 | `tests/unit/engine/workforce.test.ts` → `standing duty rejects duplicate assignees and caps per-worker duty hours` |
| F5 | `tests/unit/engine/workforce.test.ts` → `spending limits require an employed hand` |
| F6 | `tests/unit/engine/task-assignments.test.ts` → `an injured, ill or exhausted worker cannot be planned onto a chore directly` |

### Note on stale test

The prior `overhead reserve capacity ()` assertion encoded the old `schedulableCrewSlots` contract (`max(1, effectiveCrew - 1)` for any positive reserve). It was replaced with the current behavior: a modest reserve leaves the full crew schedulable and a reserve exhausting the shift hours yields 0 slots.

### Audit probe re-run (seed 1, short form)

`bun /tmp/probe-chore-capacity-bypass.ts`:

- `unset authority false true` — unset seam is fail-closed; owner exempt.
- `delegate no seam false` — no-seam delegation refused.
- `duplicate roster false VALIDATION_ERROR` — duplicate assignee rejected.
- Over-limit tool payload: `{ code: 'APPROVAL_REQUIRED', data: { limitCents: 100, costCents: 72000, approverId: 'W-1', enablingTool: 'manage_workforce' } }`.
- `invariants ok`.

## Post-implementation verification (2026-12-30)

All checks were run against the current tree after implementing the F1–F6 fixes.

| Command | Result |
|---|---|
| `bun test tests/unit/engine/chore-capacity-bypass-regression.test.ts` | **9 pass, 0 fail** (27 expectations) — new regressions for F1–F6 |
| `bun test tests/unit/engine/workforce.test.ts` | **16 pass, 0 fail** (96 expectations) |
| `bun test tests/unit/engine/task-assignments.test.ts` | **17 pass, 0 fail** (78 expectations) |
| `bun test tests/unit/engine/enh-slice-11.test.ts` | **11 pass, 0 fail** (45 expectations) |
| `bun test tests/unit/engine/foreman-delegation-scope.test.ts` | **3 pass, 0 fail** (5 expectations) |
| `bun test tests/unit/engine/p2-capacity-night-controls.test.ts -t "dispatch cannot bind more operators"` | **1 pass, 0 fail** |
| `bun test tests/unit/engine/v6-workforce-compliance.test.ts -t "re-delegation"` | **1 pass, 0 fail** |
| `bun test tests/verification-telemetry.test.ts -t "dispatch"` | **1 pass, 0 fail** |
| `bun test tests/care-welfare-evidence.test.ts -t "delegat"` | **3 pass, 0 fail** |
| `bun test tests/unit/entity-readiness/workers-spray-hand.test.ts -t "SH-14"` | **3 pass, 0 fail** |
| `bun /tmp/probe-chore-capacity-bypass.ts` (seed `1`, `createRun` → `createSession` → `invokeTool` + engine calls) | unset authority `false`, owner authority `true`; no-seam delegation refused (`APPROVAL_REQUIRED`); 100¢ limit with a 40-acre (72,000¢) order refuses with `{ enablingTool: 'manage_workforce', limitCents: 100, costCents: 72000, approverId: 'W-1' }`; duplicate roster `VALIDATION_ERROR`; unemployed `spend_limit` `WORKER_NOT_EMPLOYED`; `assertStateInvariants(state)` valid |
| `bunx biome check tests/unit/engine/chore-capacity-bypass-regression.test.ts` | clean |
| `bunx biome check <touched source files>` | only pre-existing unrelated warnings/formatter diffs elsewhere in the shared tree (import sorting in `capacity.ts`, formatter hunks in `task-assignments.ts`/`workforce.ts` not introduced here, `noShadow` warnings in existing code) |
| `bunx tsc --noEmit` (with `timeout 120`) | **environment-limited**: did not complete within 120 s, no output |
| `bun run lat check` | **pre-existing tree errors** (248 unresolved section references in unrelated test/lat files); the changed `lat.md/scheduler.md#Capacity` and `lat.md/machinery-labor.md` references resolve to existing symbols |

### Behavioural deltas verified

- F1: `withinSpendAuthority` returns `false` for non-owner workers with no seam; `W-owner` returns `true`; delegation requires an explicit `spendLimitCents`.
- F2: `APPROVAL_REQUIRED` now includes `enablingTool: 'manage_workforce'`, `limitCents`, `costCents`, `approverId`.
- F3: `schedulableCrewSlots(3, 3.36) === 3` and `schedulableCrewSlots(3, 203.36) === 0`.
- F4: duplicate assignee rosters return `VALIDATION_ERROR`; `dutyHoursReservedForState` caps at 12 h for an 8 h hand while `dutyHoursReservedRaw` keeps the raw claim.
- F5: `setSpendLimit` returns `WORKER_NOT_EMPLOYED` for unemployed workers.
- F6: direct `planChore` calls for injured/ill/exhausted workers return `OPERATOR_EXHAUSTED`.
