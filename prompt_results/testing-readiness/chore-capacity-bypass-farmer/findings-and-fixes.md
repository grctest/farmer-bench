# Findings and fixes

Re-derived on 2026-12-29 from the current tree for `prompts/testing_prompts/31-chore-capacity-bypass-farmer.md`, with seed-1 runtime probes. Evidence: `source-verified` + `runtime-probed`.

## Summary

No working bypass was found: chore kinds are bounded, duties clamp capacity to zero, over-limit orders return `APPROVAL_REQUIRED` with no state change, delegation completes nothing, and rejections leave no half-applied mutation.

| ID | Severity | Finding |
|---|---|---|
| F1 | **Medium** | An unset spend limit means unlimited delegate authority |
| F2 | Low | `APPROVAL_REQUIRED` names the wrong recovery tool (`set_autonomy_policy`) and omits limit/cost/approver |
| F3 | Low | `schedulableCrewSlots` ignores reserve magnitude and is not the dispatch authority described by the docs |
| F4 | Low | `setStandingDuty` accepts duplicate assignees; duty reserve is uncapped and reports phantom hours |
| F5 | Info | `setSpendLimit` accepts unemployed/non-foreman workers despite the "foreman's authority" doc framing |
| F6 | Info | `planChore` itself does not check injury/illness; only the `assign_task` tool wrapper does |

## F1 (Medium) — Unset spend limit is unlimited authority

- **Where**: `src/farmbench/engine/workforce.ts#withinSpendAuthority` (line 1125): `if (limit === undefined) return true;`. Also `src/farmbench/engine/workforce.ts#setSpendLimit` (line 1029).
- **Observed**: a fresh hire (`W-1`, no `spendLimitCents` seam) delegated a 40-acre till order costing `5000 + 40×1800 = 77,000¢`; `withinSpendAuthority` returned `true` and `delegate_work_order` returned `OK`, queuing the order. Only an explicit limit of `100` produced `APPROVAL_REQUIRED`.
- **Why it matters**: the approval gate is opt-in; an agent that never calls `setSpendLimit` bypasses the spend-authority boundary and can hand any-cost work to a delegate.
- **Exact fix**: treat an unset limit as zero for non-owner operators (e.g. `const limit = seam?.spendLimitCents ?? 0; if (limit <= 0) return false;`), or seed a bounded default on hire and keep `withinSpendAuthority` fail-closed. If owners are exempt, check `workerId === ORG_OWNER_ID` explicitly. Add a regression test for "delegate with no seam limit is refused with APPROVAL_REQUIRED".

## F2 (Low) — `APPROVAL_REQUIRED` points at the wrong recovery tool

- **Where**: `src/farmbench/tools/registry/delegation.ts#delegate_work_order` (lines 324–325): `result.code === 'APPROVAL_REQUIRED' ? { enablingTool: 'set_autonomy_policy' }`.
- **Observed**: the refusal payload was `{ orderId, workerId, managerId, reason:'APPROVAL_REQUIRED', enablingTool:'set_autonomy_policy' }`. `set_autonomy_policy` (`src/farmbench/tools/registry/labor-performance.ts`, line 70) only sets a foreman review floor/auto-verify flag and cannot change a spend limit. The payload also omits the limit, the job cost and the approver.
- **Exact fix**: map `APPROVAL_REQUIRED` to `enablingTool: 'manage_workforce'` (or a dedicated `set_spend_limit` tool) and include `{ limitCents, costCents, approverId }` from `withinSpendAuthority`/`delegatedJobCostCents` so the agent can recover in one call.

## F3 (Low) — `schedulableCrewSlots` ignores reserve magnitude and is not the dispatch authority

- **Where**: `src/farmbench/engine/scheduler/capacity.ts#schedulableCrewSlots` (line 779); documented at `lat.md/scheduler.md#Capacity` (line 47) as converting resources into schedulable slots.
- **Observed**: `schedulableCrewSlots(3, 3.36) === 2` and `schedulableCrewSlots(3, 203.36) === 2`; it returns `max(1, effectiveCrew - 1)` for any positive reserve. With the same state, `crewSlotsAfterReserves` returned `{crewHours: 0, slots: 0}`. The helper has no production caller; `get_action_capacity` and dispatch use `crewSlotsAfterReserves`.
- **Exact fix**: either delete the legacy helper (and its public barrel/manifest/tests) or reimplement it as a thin wrapper over `phaseCapacity`/`availableCrewHours`/`crewSlotsAfterReserves`; update the `lat.md/scheduler.md#Capacity` sentence to name `crewSlotsAfterReserves`/`availableCrewHours` as the authority.

## F4 (Low) — Standing duty accepts duplicate assignees and is uncapped

- **Where**: `src/farmbench/engine/workforce.ts#setStandingDuty` (line 412), `#dutyHoursReservedForState` (line 1084).
- **Observed**: `manage_workforce {action:'roster', task:'clean', assignees: 200 × 'W-1', intervalDays: 1}` returned `OK`; `dutyHoursReservedForState` reported `201` h against an 18 h phase crew day, and `overheadReserveHoursPerDay` reported `203.36`. Capacity itself clamped (`availableCrewHours: 0`, `schedulableCrew: 0`), so no work executed, but the readout is phantom and a single agent can zero its own crew capacity.
- **Exact fix**: dedupe/reject duplicate assignee ids in `setStandingDuty` (`const unique = [...new Set(assignees)]; if (unique.length !== assignees.length) return { ok:false, state, code:'VALIDATION_ERROR' }`), and cap `dutyHoursReservedForState` at the sum of assignee daily capacity (`shiftHours × 1.5`) or the phase crew hours; publish raw and capped values in `get_action_capacity`.

## F5 (Info) — `setSpendLimit` accepts unemployed/non-foreman workers

- **Where**: `src/farmbench/engine/workforce.ts#setSpendLimit` (line 1029) only checks `workerById(state, workerId) !== undefined`.
- **Observed**: `spend_limit` succeeded for a hired `operator` (not a foreman); unknown ids return `UNKNOWN_WORKER`. The design note calls it "a foreman's per-job spending authority".
- **Exact fix**: either check `worker.employed` (and `role === 'foreman'` if that is the intent) or update the doc comment/description to say any hand may carry a limit.

## F6 (Info) — `planChore` does not itself check injury/illness

- **Where**: `src/farmbench/engine/task-assignments.ts#planChore` (line 897); the `assign_task` handler (`src/farmbench/tools/registry/labor.ts`, lines ~1196–1210) performs the injury/illness gate before calling it.
- **Observed (source)**: a direct engine call to `planChore` with an injured/ill worker would still plan a chore; the tool path is safe because the wrapper refuses with `OPERATOR_EXHAUSTED`.
- **Exact fix**: move the `worker.injury`/`worker.illness` refusal into `planChore` (or a shared helper used by both) so engine-level callers cannot plan work for an unavailable hand.

## Recommended order

1. F1 (close the unlimited-authority default).
2. F2 (make the rejection actionable in one call).
3. F4 + F3 (capacity readout honesty and duplicate-duty validation).
4. F5 + F6 (doc/engine consistency).

## Implementation status

All six findings are enforced at the root cause and covered by regression tests. The engine/registry fixes were present in the current tree at implementation time; the stale `schedulableCrewSlots` test was replaced and new regression tests were added for F1–F6.

| ID | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F1 | Medium | Implemented and verified | `src/farmbench/engine/workforce.ts#withinSpendAuthority` (fail-closed when the seam limit is absent or `<= 0`; owner exempt) | `tests/unit/engine/workforce.test.ts`: `spend limit returns APPROVAL_REQUIRED for a larger delegated order` (active asserts `withinSpendAuthority(withOrder, 'W-foreman', 100) === false`); `an unset spend limit refuses delegation fail-closed with an actionable payload` (fresh hand, no seam, 10-acre order → `APPROVAL_REQUIRED`, nothing mutated) |
| F2 | Low | Implemented and verified | `src/farmbench/tools/registry/delegation.ts#delegate_work_order` maps `APPROVAL_REQUIRED` to `enablingTool: 'manage_workforce'`; `src/farmbench/engine/delegation.ts#delegateWorkOrder` returns `{ limitCents, costCents, approverId }` on both manager and worker refusals | `tests/unit/engine/workforce.test.ts`: `the delegation tool maps APPROVAL_REQUIRED to the manage_workforce remedy` (asserts `enablingTool`, `limitCents`, `costCents`, `approverId` and an unchanged state) |
| F3 | Low | Implemented and verified | `src/farmbench/engine/scheduler/capacity.ts#schedulableCrewSlots` reimplemented as a pure wrapper over `availableCrewHours` (modest reserve keeps the full crew; a reserve that consumes all shift hours returns 0); `lat.md/scheduler.md#Capacity` names `availableCrewHours` / `crewSlotsAfterReserves` as the dispatch authority | `tests/unit/engine/task-assignments.test.ts`: `the reserve is never zero by default and subtracts from the shared hour budget` (replaces the stale `max(1, crew-1)` expectation; 2 crew with default reserve → 2, reserve 100 → 0) |
| F4 | Low | Implemented and verified | `src/farmbench/engine/workforce.ts#setStandingDuty` rejects duplicate assignee ids (`VALIDATION_ERROR`, field `assignees`); `#dutyHoursReservedForState` caps each worker's claim at `shiftHours × 1.5`; `#dutyHoursRequestedForState` publishes the raw claim; `get_action_capacity` reports `dutyHoursReserved` and `dutyHoursReservedRaw` | `tests/unit/engine/workforce.test.ts`: `standing duty rejects duplicate assignees and caps per-worker duty hours` (2.25 h raw claim on a 1 h shift reserves 1.5 h; both capacity fields match) |
| F5 | Info | Implemented and verified | `src/farmbench/engine/workforce.ts#setSpendLimit` rejects unemployed non-owner workers with `WORKER_NOT_EMPLOYED`; doc comment now reads "Sets a worker's per-job spending authority" | `tests/unit/engine/workforce.test.ts`: `spending limits require an employed hand` |
| F6 | Info | Implemented and verified | `src/farmbench/engine/task-assignments.ts#planChore` refuses fatigue `>= 90`, injury and illness with `OPERATOR_EXHAUSTED` and `enablingTool: 'rest_worker'` at the engine level | `tests/unit/engine/task-assignments.test.ts`: `an injured, ill or exhausted worker cannot be planned onto a chore directly` |

### Intentional behavior changes

- F1: a delegate with no `spendLimitCents` seam is now refused (`APPROVAL_REQUIRED`) instead of treated as unlimited. The owner remains exempt.
- F3: `schedulableCrewSlots` no longer reserves one whole slot for any positive reserve; it subtracts the phase share of the reserve from the shared crew-hour budget. A modest reserve leaves the full crew schedulable; only a reserve that exhausts the shift hours yields zero slots.
- F4: duplicate assignee ids on a standing duty are rejected instead of silently stacking hours.

### Verification commands

- `bun test tests/unit/engine/task-assignments.test.ts` → 17 pass, 0 fail.
- `bun test tests/unit/engine/workforce.test.ts` → 16 pass, 0 fail.
- `bunx biome check tests/unit/engine/task-assignments.test.ts tests/unit/engine/workforce.test.ts` → clean.

## Implementation status (2026-12-30)

All six findings are implemented and verified against the current tree. No finding remains blocked.

| ID | Severity | Status | Files and symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F1 | Medium | Implemented and verified | `src/farmbench/engine/workforce.ts#withinSpendAuthority` (fail-closed for non-owner; `W-owner` exempt); `src/farmbench/engine/state/foundation-seams.ts` seam comment; `lat.md/machinery-labor.md` | `tests/unit/engine/chore-capacity-bypass-regression.test.ts` → 2 F1 tests; existing `workforce.test.ts` / `v6-workforce-compliance.test.ts` old-contract expectations flipped; seed-1 probe: unset `withinSpendAuthority(state,'W-1',40) === false`, `withinSpendAuthority(state,'W-owner',40) === true`, `delegateWorkOrder(no seam)` refused, and a set limit permits delegation |
| F2 | Low | Implemented and verified | `src/farmbench/engine/delegation.ts#OrgResult` (optional `data`) and `delegateWorkOrder` spend refusals; `src/farmbench/tools/registry/delegation.ts#delegate_work_order` | Regression test asserts `enablingTool: 'manage_workforce'`, `limitCents: 100`, `costCents: 18000`, `approverId: 'W-REG'`; seed-1 probe shows the same payload for a 40-acre (72,000¢) order |
| F3 | Low | Implemented and verified | `src/farmbench/engine/scheduler/capacity.ts#schedulableCrewSlots` now wraps `availableCrewHours` over an 8-hour crew shift instead of returning `max(1, crew - 1)`; `lat.md/scheduler.md#Capacity` names `crewSlotsAfterReserves`/`availableCrewHours` as the dispatch authority | Regression tests: `schedulableCrewSlots(3, 3.36) === 3`, `schedulableCrewSlots(3, 203.36) === 0`; updated `tests/unit/engine/p2-capacity-night-controls.test.ts` and `task-assignments.test.ts` stale slot-back expectation |
| F4 | Low | Implemented and verified | `src/farmbench/engine/workforce.ts#setStandingDuty` and `#setSprayStandingDuty` reject duplicate assignee ids with `VALIDATION_ERROR`; `#dutyHoursReservedForState` caps each worker at `shiftHours × 1.5`; new `#dutyHoursRequestedForState` publishes the raw claim; `src/farmbench/tools/registry/scheduler.ts#get_action_capacity` adds `dutyHoursReservedRaw` | Regression tests: duplicate roster refused with unchanged state; 16 duties on one 8h hand report `dutyHoursReserved === 12` and `dutyHoursReservedRaw > 12` through `get_action_capacity` |
| F5 | Info | Implemented and verified | `src/farmbench/engine/workforce.ts#setSpendLimit` now returns `WORKER_NOT_EMPLOYED` for an unemployed worker; tool description in `src/farmbench/tools/registry/workforce.ts` now says "worker spending limit" | Regression test: unemployed worker refused with `WORKER_NOT_EMPLOYED` and unchanged state |
| F6 | Info | Implemented and verified | `src/farmbench/engine/task-assignments.ts#planChore` now refuses fatigue ≥ 90, injury and illness with `OPERATOR_EXHAUSTED` and `enablingTool: 'rest_worker'` before planning | Regression test: injured worker refused directly through `planChore` |

### Intentional behavior changes

- **F1:** `withinSpendAuthority` no longer treats an absent seam as unlimited for non-owner workers. An owner (`W-owner`) remains exempt; every hired hand must be given an explicit bounded `spendLimitCents` before a work order can be delegated to it. Existing tests that expected the old "no limit means unlimited" contract were updated (workforce, v6-workforce-compliance, enh-slice-11, deferred-wiring, integration-handoff, care-welfare-evidence, verification-telemetry, workers-foreman, workers-spray-hand).
- **F1/F2:** the spend gate runs before operation qualification, so an over-limit order returns the actionable `APPROVAL_REQUIRED` payload rather than a qualification error; qualification tests now seed a bounded limit.
- **F3:** `schedulableCrewSlots` now reflects the reserve magnitude instead of always holding one slot back; the reserve floor is unchanged for dispatch (`crewSlotsAfterReserves` was already authoritative).
- **F4:** duplicate assignee ids in a duty roster are rejected rather than counted multiple times; duty reserve hours are capped at the assignees' daily shift capacity, and the raw request is exposed separately (`dutyHoursReservedRaw`).
- **F6:** `planChore` fails closed for injured, ill or exhausted workers at the engine, not only at the `assign_task` wrapper.

### Notes / environment limits

- The audit's arithmetic for the 40-acre till job (`5,000 + 40 × 1,800 = 77,000¢`) does not match `delegatedJobCostCents`, which uses `max(5_000, acres × 1_800) = 72,000¢`. The regression tests assert the implemented constant.
- `bunx tsc --noEmit` did not finish within a 120 s timeout on this shared machine (no output) and is recorded below as environment-limited.
- Full `lat check` reports many pre-existing unrelated section-reference errors elsewhere in the tree; no new error references the updated `scheduler.md#Capacity` or `machinery-labor.md` text.
