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
