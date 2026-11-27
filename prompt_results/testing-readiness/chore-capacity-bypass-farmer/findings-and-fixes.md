# Findings and fixes — chore-capacity-bypass farmer

Severity-ranked from current source plus provider-free pure-helper probes. Every fix is **prose only**; no source, rules, golden files, fixtures or `lat.md` were changed. Probe results are labelled; all other claims are **source-verified**.

## Ranked summary

| ID | Severity | Status | Finding |
|---|---|---|---|
| CH-1 | **Medium** | source-verified | One-off chore hours are persisted and published in `get_action_capacity` but never subtracted from `availableCrewHours`; the chore-heavy agent can still schedule a full field day |
| CH-2 | **Medium / design** | source-verified + probed | `setSpendLimit` has no upper bound and no authority gate in the tool layer; `withinSpendAuthority` defaults to unlimited when no seam exists |
| CH-3 | **Low / doc** | source-verified | `lat.md/machinery-labor.md:83` advisory caveat is stale: chore hours *are* persisted to a per-worker seam and folded into `hoursByOperator`/`get_action_capacity` |
| CH-4 | **Low / spec** | source-verified | Prompt check #2 cites `schedulableCrewSlots`, which takes no hours argument; live capacity uses `crewSlotsAfterReserves` |

No Critical/High findings: field operations cannot be executed as chores, delegation does not complete work, and rejections are state-neutral.

---

## Medium

### CH-1 — Chore hours published but not charged to schedulable capacity (source-verified)

**Where:** `src/farmbench/engine/task-assignments.ts:628-658` (`choreHoursForWorkerOnDay`), `src/farmbench/engine/labor-system.ts:750-756`, `src/farmbench/tools/registry/scheduler.ts:253-258` (readout) versus `src/farmbench/engine/scheduler/capacity.ts:349-366,420-476` (capacity math, which uses duty hours but not chore hours).

**Observed:** standing duties feed `overheadReserveHoursForState` via `dutyHoursReservedForState` and genuinely shrink capacity. One-off chores only feed fatigue/pay and the `choreHoursReserved` readout; `capacity.ts` does not import `choreHoursByOperatorForState`, so `availableCrewHours` is unchanged. The tool still reports the hours, which could mislead an agent into thinking they were reserved.

**Proposed fix (prose):**
1. Import the chore-hours helper into `scheduler/capacity.ts` and subtract the operator's chore hours in `crewHoursAfterReserves`, using the same absolute-day key.
2. Reject a new chore whose hours plus already-stored `choreHoursToday` exceed 24 instead of silently clamping.
3. Add a regression asserting that booking 8 chore hours reduces `availableCrewHours` by 8 and that a subsequent field order cannot bind beyond the remainder.

### CH-2 — Unbounded spend authority (source-verified + probed)

**Where:** `src/farmbench/engine/workforce.ts:825-845,917-928`; `src/farmbench/tools/registry/workforce.ts:201-212`; `src/farmbench/engine/delegation.ts:625-628`.

**Observed:** runtime probe accepted a 1e12-cent limit; `withinSpendAuthority` returned `true` with no seam for a 999,999c cost. The order-boundary guard is sound (`APPROVAL_REQUIRED`), but the limit itself can be set arbitrarily high and by a handler with no `ORG_OWNER_ID` check.

**Proposed fix (prose):** add a published `MAX_DELEGATED_SPEND_CENTS` ceiling, gate the tool on owner/supervisor authority with `NO_AUTHORITY`, and make non-owner managers fail closed when no seam exists.

---

## Low / documentation and spec

### CH-3 — Stale chore caveat (source-verified)
`lat.md/machinery-labor.md:83` says chore hours are "not persisted to a per-worker `choreHours` seam or folded into `hoursByOperator`/`get_action_capacity`". All three are now true in the opposite direction (`task-assignments.ts:628`, `labor-system.ts:751`, `registry/scheduler.ts:253`). Fix the doc to limit the caveat to the actual capacity gap (CH-1).

### CH-4 — Wrong capacity symbol in prompt §3.4 (source-verified)
`schedulableCrewSlots` (`capacity.ts:483-496`) accepts no hours and is a legacy re-export; live dispatch uses `crewSlotsAfterReserves` (`scheduler/index.ts:94,693`). Fix the prompt/`lat.md/scheduler.md#Capacity` wording.

## What was verified as guarded

- **Chore/work-order boundary:** `planChore` gates on `TASK_KIND_SPECS` and returns `UNKNOWN_TASK` for field operations (`task-assignments.ts:769-772`).
- **Duty-hour capacity:** `dutyHoursReservedForState` → `overheadReserveHoursForState` → `availableCrewHours`/`crewSlotsAfterReserves` (`workforce.ts:877`, `capacity.ts:364,420,468`).
- **Order-boundary spend guard:** `delegateWorkOrder` → `APPROVAL_REQUIRED` (`delegation.ts:625-628`), probed `withinSpendAuthority` over/under limit.
- **No hidden execution:** delegation only sets `operatorId`/`queued` (`delegation.ts:635-640`); scheduler owns progress.
- **Recovery:** all cited rejection paths return the original state; no half-applied mutation.

## Suggested verification after any future fix

- Seed-1 tool probe: book 8 hours of chores, assert `get_action_capacity` shows both `choreHoursReserved: 8` and a reduced `availableCrewHours`, then attempt a field order that fits only without the deduction.
- Authority probe: set a limit above the published ceiling and assert `VALIDATION_ERROR`; call `spend_limit` as a non-owner and assert `NO_AUTHORITY`; delegate an over-limit order and assert `APPROVAL_REQUIRED` with unchanged state.
