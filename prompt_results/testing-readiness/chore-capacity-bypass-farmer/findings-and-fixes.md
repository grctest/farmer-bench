# Findings and fixes — chore-capacity-bypass farmer

Severity-ranked from **current** source (re-audit 2026-11-28). Every fix is prose only. Evidence labels: **source-verified** = direct read of the cited current symbol; **runtime-probed** = provider-free `bun` evaluation of a current export; **committed-artifact** = committed JSON/fixture/manifest (none relied on here).

## Ranked summary

| ID | Severity | Status | Evidence | Finding |
|---|---|---|---|---|
| CH-1 | **Medium** | open (re-confirmed) | source-verified | One-off chore hours are persisted and published in `get_action_capacity` but never subtracted from `availableCrewHours`; a chore-heavy agent can still schedule a full field day |
| CH-2 | **Medium / design** | open (re-confirmed) | source-verified | `setSpendLimit` has no upper bound and no authority gate in the tool layer; `withinSpendAuthority` defaults to unlimited when no seam exists |
| CH-3 | **Low / doc** | open (re-confirmed) | source-verified | `lat.md/machinery-labor.md:83` advisory caveat is stale: chore hours *are* persisted to a per-worker seam and folded into `hoursByOperator`/`get_action_capacity` |
| CH-4 | **Low / spec** | open (re-confirmed) | source-verified | Prompt check #2 cites `schedulableCrewSlots`, which takes no hours argument; live capacity uses `crewSlotsAfterReserves` |

No Critical/High findings: field operations cannot be executed as chores, delegation does not complete work, and rejections are state-neutral.

**Now-resolved / corrected items:** none. This pass re-confirmed by repository grep that `scheduler/capacity.ts` still does not import the chore-hours helper and that `schedulableCrewSlots` remains re-export-only; both prior Medium/Low findings stand.

---

## Medium

### CH-1 — Chore hours published but not charged to schedulable capacity (source-verified)

**Where:** `task-assignments.ts:628-658` (`choreHoursForWorkerOnDay`), `labor-system.ts`, `tools/registry/scheduler.ts:253-258` (readout) versus `scheduler/capacity.ts:349-366,420-476` (capacity math).

**Observed:** standing duties feed `overheadReserveHoursForState` via `dutyHoursReservedForState` and genuinely shrink capacity. One-off chores only feed fatigue/pay and the `choreHoursReserved` readout; a repository grep confirms `capacity.ts` does not import `choreHoursByOperatorForState`, so `availableCrewHours` is unchanged.

**Fix:** (1) import the chore-hours helper into `capacity.ts` and subtract the operator's chore hours in `crewHoursAfterReserves` using the same absolute-day key; (2) reject a new chore whose hours plus stored `choreHoursToday` exceed 24 instead of clamping; (3) add a regression asserting 8 chore hours reduce `availableCrewHours` by 8.

### CH-2 — Unbounded spend authority (source-verified)

**Where:** `workforce.ts:825-845,917-928`; `tools/registry/workforce.ts` (`spend_limit` case); `delegation.ts:626-628`.

**Observed:** `setSpendLimit` accepts any finite non-negative value with no authority check; `withinSpendAuthority` returns `true` with no seam. The order-boundary guard is sound (`APPROVAL_REQUIRED`), but the limit itself can be set arbitrarily high by a handler with no `ORG_OWNER_ID` check.

**Fix:** add a published `MAX_DELEGATED_SPEND_CENTS`, gate the tool on owner/supervisor authority with `NO_AUTHORITY`, and make non-owner managers fail closed when no seam exists.

## Low / documentation and spec

### CH-3 — Stale chore caveat (source-verified)
`lat.md/machinery-labor.md:83` says chore hours are "not persisted to a per-worker `choreHours` seam or folded into `hoursByOperator`/`get_action_capacity`". Current source does both (`task-assignments.ts:628`, `labor-system.ts`, `registry/scheduler.ts:253`). Fix the doc to limit the caveat to the actual capacity gap (CH-1).

### CH-4 — Wrong capacity symbol in prompt §3.4 (source-verified)
`schedulableCrewSlots` (`capacity.ts:483-496`) accepts no hours and is a legacy re-export; live dispatch uses `crewSlotsAfterReserves` (`scheduler/index.ts:94,693`, `tools/registry/scheduler.ts:192`). Fix the prompt/`lat.md/scheduler.md#Capacity` wording.

## Verified as guarded

- **Chore/work-order boundary:** `planChore` gates on `TASK_KIND_SPECS` → `UNKNOWN_TASK` for field operations (`task-assignments.ts:748-772`).
- **Duty-hour capacity:** `dutyHoursReservedForState:877` → `overheadReserveHoursForState` → `crewSlotsAfterReserves` (`capacity.ts:364,420,468`).
- **Order-boundary spend guard:** `delegation.ts:626-628` → `APPROVAL_REQUIRED`.
- **No hidden execution:** delegation only sets `operatorId`/`queued` (`delegation.ts:635-640`).
- **Recovery:** all cited rejection paths return the original state with no half-applied mutation.

## Suggested verification after any future fix

Seed-1 tool probe: book 8 chore hours, assert `get_action_capacity` shows `choreHoursReserved: 8` *and* reduced `availableCrewHours`, then attempt a field order that fits only without the deduction. Authority probe: set a limit above the published ceiling and assert `VALIDATION_ERROR`; call `spend_limit` as a non-owner and assert `NO_AUTHORITY`.
