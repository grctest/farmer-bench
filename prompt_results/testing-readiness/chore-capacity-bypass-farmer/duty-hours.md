# Duty hours — chore-capacity-bypass farmer

## Verdict

**Partially guarded.** Standing duty hours raise the published overhead reserve and reduce schedulable capacity; one-off chore hours are persisted and reported but are not subtracted from the schedulable-hours budget.

## Design intent (lat.md)

- `lat.md/scheduler.md#Capacity` (`:31-37`) says `[[src/farmbench/engine/scheduler/capacity.ts#schedulableCrewSlots]]` and `overheadReserveHoursForState` hold back a minimum reserve from each phase.
- `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters` (`:83-85`) says standing-duty hours from `dutyHoursForWorkerOnDay` and `overheadReserveHoursForState` reach capacity budgeting, and adds an *advisory caveat* that one-off `planChore` hours are "not persisted to a per-worker `choreHours` seam or folded into `hoursByOperator`/`get_action_capacity`" — partially stale, see below.
- The prompt §3.2 requires standing-duty hours to reach `schedulableCrewSlots` and be capped at real capacity.

## Source verification (source-verified)

- `src/farmbench/engine/workforce.ts:877-885` — `dutyHoursReservedForState(state)` sums `CARE_TASK_SPECS[task].hours × assignees / interval` over standing duties.
- `src/farmbench/engine/scheduler/capacity.ts:349-366` — `overheadReserveHoursForState` adds `dutyHoursReservedForState(state)` to the computed reserve (minus net automation hours, floored at `MIN_OVERHEAD_RESERVE_HOURS_PER_DAY`). Duty hours therefore reduce `availableCrewHours` (`:420-432`) and hence `crewSlotsAfterReserves` (`:468-476`).
- `src/farmbench/engine/task-assignments.ts:628-658` — `choreHoursForWorkerOnDay` reads `workerSeams[].choreHoursToday` keyed by absolute day, bounded to 24 hours; `choreHoursByOperatorForState` aggregates them. **The stale doc caveat is false on this point.**
- `src/farmbench/engine/labor-system.ts:750-756` — chore hours are folded into `hoursByOperator` alongside order hours (feeding fatigue/wellbeing/pay paths). **Also false in the caveat.**
- `src/farmbench/tools/registry/scheduler.ts:253-258` — `get_action_capacity` publishes `choreHoursReserved` and `choreHoursByOperator`. **Also false in the caveat.**
- **Residual gap (source-verified):** `capacity.ts` never imports `choreHoursByOperatorForState`; `crewHoursAfterReserve` (`workforce.ts:862-868`) subtracts only on-call reserve hours, and `crewHoursAfterReserves` (`capacity.ts:439-455`) subtracts the overhead reserve and parlor hours. One-off chore hours are *displayed*, not *deducted*, from the schedulable budget.
- `schedulableCrewSlots` itself (`capacity.ts:483-496`) still cannot reject hours (see `overtime-and-fatigue-farmer/capacity-ceiling.md`); live callers use `crewSlotsAfterReserves`.

## Observed state changes / rejection codes / score effects

- **Source-verified, not runtime-probed:** over-booking a standing duty raises `overheadReserveHoursForState`, shrinking `availableCrewHours` to zero once the reserve exceeds the phase's crew hours; subsequent orders stay `proposed`/queued rather than executing. By contrast, booking many one-off chores raises fatigue/pay and the `choreHoursReserved` readout but leaves `availableCrewHours` unchanged.
- **Rejection codes:** `PHASE_CAPACITY`/queueing via `maybeActivateCropWorkOrder`; no rejection at `planChore` for total daily chore hours beyond the seam's 24-hour clamp (the clamp silently bounds the stored value).
- **Score effect:** standing-duty abuse is capacity-bound; one-off chore abuse can consume worker hours and pay without reducing field-work capacity, so a chore-heavy day can coexist with a fully scheduled field day.

## Gap

Two findings: (a) the `lat.md/machinery-labor.md:83` caveat is stale in three specific claims; (b) one-off chore hours are not deducted from schedulable crew hours even though they are published in the capacity readout. Severity Medium for (b), Low/doc for (a).

## Fix direction (prose only)

1. Import `choreHoursByOperatorForState` into `scheduler/capacity.ts` and subtract the relevant operator's chore hours in `crewHoursAfterReserves`, so `availableCrewHours` reflects the same seam the readout publishes.
2. Reject (rather than clamp) a chore whose `effectiveHours` plus already-recorded `choreHoursToday` exceeds 24, returning a code that names the remedy.
3. Update `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters` to state the now-true persistence/reporting and limit the caveat to the actual capacity gap.
