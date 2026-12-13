# Stage 4 - Scheduling, capacity and duties

Stage verdict: **Partially functional**.

Standing duties, night muster chores and herd sessions are budgeted and fatigue-tracked. BCS, footbath, quarantine and movement are not scheduled work at all.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Standing duties | [[src/farmbench/engine/workforce.ts#setStandingDuty]] (312-390); capacity via [[src/farmbench/engine/workforce.ts#dutyHoursReservedForState]] (905-914) and [[src/farmbench/engine/scheduler/capacity.ts#resolveOverheadReserveHours]] (746-765). |
| Night work exposure | `assign_task` for `night_check`/`lambing_watch` increments `nightWorkExposure` (labor.ts:1390-1417); the Night pass charges 5 fatigue per exposure and burns a recovery night (labor-system.ts:100-110, 1157-1186). |
| Herd sessions | trim/weigh/drench consume the direct-chore allowance and real crew hours (scheduler.md; herd-work.ts:38-53, 126-205). |
| BCS | `track_condition` takes no operator and charges no hours (animal-care.ts:904-950).
| Footbath | `dip_footbath` takes no operator and charges no hours (animal-care.ts:1853-1900).
| Quarantine | `quarantine_herd` is instant and free (registry-livestock-sales.ts:1726-1766).
| Movement | `manage_livestock action:movement` mints a certificate from persisted history with no operator (registry-livestock-followups.ts:150-240).
| Missed duties visible | `standingDutyAlerts` (workforce.ts:824-848); duty completions with no_show at Night (workforce.ts:689-822).

## Findings

- **STK-04 (Medium)** - BCS, footbath, quarantine and movement bind no worker, so the stockperson has no role in them.
- **STK-08 (Low)** - the Night duty pass does not enforce the daily shift cap and combines order and duty hours by `max` (labor-system.ts:774-793).
