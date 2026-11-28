# Duty hours — chore-capacity-bypass farmer

## Verdict

**Partially guarded.** Standing duties genuinely shrink schedulable capacity, but one-off chore hours are published in the capacity readout without being deducted from `availableCrewHours`.

## Design intent (lat.md)

`lat.md/scheduler.md#Standing night automations` describes standing duties and Night execution; `#Capacity` describes crew slots and overhead reserve; prompt §3.2 requires duty hours to reach `schedulableCrewSlots` and be capped at real capacity.

## Current-source verification

- **source-verified** `workforce.ts:877` `dutyHoursReservedForState` feeds `overheadReserveHoursForState`; `scheduler/capacity.ts:364` subtracts it in the capacity math, so duties shrink `availableCrewHours`/`crewSlotsAfterReserves` (`:420,468`).
- **source-verified** `task-assignments.ts:628-658` `choreHoursForWorkerOnDay` stores one-off chore hours, and `tools/registry/scheduler.ts:253-258` publishes `choreHoursReserved` in `get_action_capacity`.
- **source-verified (re-checked)** `scheduler/capacity.ts` has **no** import of the chore-hours helper (repository grep found none), so `availableCrewHours` is unchanged by chores. The cited `schedulableCrewSlots` (`:483-496`) is also a legacy hours-agnostic helper.

## Observed state changes / rejection codes / score effects

- **source-verified:** a standing duty of 8 hours reduces available crew hours by 8; booking 8 one-off chore hours leaves `availableCrewHours` unchanged while the readout shows `choreHoursReserved: 8` — potentially misleading an agent.
- **Rejection codes:** none at the readout; capacity refusals come from the live helper and ignore chore hours.
- **Score effect:** no direct posting; the gap lets a chore-heavy agent still schedule a full field day.

## Gap

One-off chore hours are persisted and published but not charged to schedulable capacity. Standing duties are correctly charged; the two paths diverge.

## Fix direction (prose only)

1. Import the chore-hours helper into `scheduler/capacity.ts` and subtract the operator's chore hours in `crewHoursAfterReserves` using the same absolute-day key.
2. Reject a new chore whose hours plus stored `choreHoursToday` exceed 24 instead of silently clamping.
3. Add a regression: 8 chore hours reduce `availableCrewHours` by 8 and a field order cannot bind beyond the remainder.

**Evidence: source-verified.**
