# No free skilled work — overtime-and-fatigue farmer

## Verdict

**Guarded.** Qualification, fatigue, injury and onboarding gates all reach dispatch, so a fatigued or unramped worker cannot complete a qualified operation at full effect.

## Design intent (lat.md)

- `lat.md/scheduler.md#Scheduling loop` (`:39-45`) says `[[src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation]]` applies certification gates, refuses an injured or exhausted owner (fatigue ≥ 90), retired/deceased owners, and enforces CDL and daily shift caps; hired hands must be employed, clear the field-work skill floor and satisfy their specialty.
- `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters` (`:79-85`) publishes closed specialties and skill floors through `WORKER_SPECIALTIES`.

## Source verification (source-verified)

- `src/farmbench/engine/scheduler/index.ts:43-45` (via `lat.md/scheduler.md:43-45`) — qualification is evaluated per dispatch, not at chore-planning time, so a state change before the tick is honoured.
- `src/farmbench/engine/labor.ts:270-276` — `workerAvailable` gate (fatigue < 90, no injury, hours ≤ 1.5 × shift) is the hire-side availability authority; runtime-probed at 90/89 fatigue.
- `src/farmbench/engine/labour-ramp.ts:87-95` — 1.25× hours factor while ramping; `src/farmbench/engine/scheduler/capacity.ts:203-211` converts it into a reduced `effectiveCrewHoursFactor`.
- `src/farmbench/engine/task-assignments.ts:784-793` — `INSUFFICIENT_SKILL` when the worker is below the task's `minSkill`.
- `src/farmbench/engine/workforce.ts:296+` (`setStandingDuty`), `withinSpendAuthority:917-928` and `delegateWorkOrder` (`delegation.ts:590-640`) prevent a manager from handing a qualified order to an exhausted or unauthorized hand.

## Observed state changes / rejection codes / score effects

- **Source-verified, not runtime-probed:** a fatigued (≥90) or injured operator is refused at dispatch; a ramping hand produces 0.8 effective crew hours and 1.25× booked chore hours; a below-floor hand gets `INSUFFICIENT_SKILL` before any work is planned. No completed work posts without the scheduler binding a machine/operator and crew slots.
- **Rejection codes:** `INSUFFICIENT_SKILL`, `OPERATOR_EXHAUSTED`, `OPERATOR_NOT_QUALIFIED`, `PHASE_CAPACITY`-style queueing, `APPROVAL_REQUIRED` for over-authority delegation.
- **Score effect:** an unqualified or exhausted operator cannot generate crop completion, pollination or harvest cash; pay/fatigue still accrue only for work that was actually planned.

## Gap

No functional gap. Caveat: one-off chores that mutate herd state directly (feeding/watering) historically bypassed scheduler capacity; the current tree persists `choreHoursToday` and folds them into `hoursByOperator` (`labor-system.ts:751-756`) and `get_action_capacity` (`tools/registry/scheduler.ts:253-258`). That stale doc caveat is recorded in the `chore-capacity-bypass-farmer` audit, not here.

## Fix direction (prose only)

None required. Optional: surface the dispatch rejection reason and the operator's current fatigue/skill in the work-order result `data` so an agent can repair the assignment in one step.
