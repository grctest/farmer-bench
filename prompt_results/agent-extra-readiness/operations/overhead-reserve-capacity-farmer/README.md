# Overhead-reserve capacity farmer - agentic readiness audit

Narrow lens: **per-phase overhead reserve, crew-hour slots and truck-slot bounds really constrain dispatch** through the public tool surface and the 365-day season.

- **Verdict:** the overhead reserve is derived once (`resolveOverheadReserveHours`) and used by both dispatch and the capacity report; crew-hour and machine bounds are enforced in the dispatch loop with queueing on exhaustion. One material gap: `get_action_capacity` reports raw crew slots and truck fleet size instead of the net slots dispatch can bind (bound operators and bound trucks are not deducted), so its numbers can overstate capacity.
- **Severity counts:** Critical 0, High 0, Medium 1, Low 3. See [findings-and-fixes.md](findings-and-fixes.md).
- **Evidence style:** source-only (symbol + live-caller chain). No dispatcher or `--seed 1` runtime probe was executed in this batch; runtime behaviour is **not re-probed** (see [verification.md](verification.md)).

## Stage documents

1. [Orientation](stage-1-orientation.md) - crew hours, truck slots and reserve before ordering.
2. [Capacity report](stage-2-capacity-report.md) - `get_action_capacity` vs what dispatch binds.
3. [Reserve derivation](stage-3-reserve-derivation.md) - `overheadReserveHoursForState` deduction.
4. [Crew-hour slots](stage-4-crew-hour-slots.md) - `availableCrewHours` as a bound.
5. [Schedulable slots](stage-5-schedulable-slots.md) - `schedulableCrewSlots` vs `availableSlotsFor`.
6. [Defaults](stage-6-defaults.md) - `DEFAULT_CAPACITY_RESOURCES` as baseline.
7. [Overload probe](stage-7-overload-probe.md) - queueing instead of over-binding.
8. [Evidence and settlement](stage-8-evidence-settlement.md) - reserve constrained in settled work.

## Design sources

- `lat.md/scheduler.md#Capacity`
- `lat.md/scheduler.md#Crew capacity caveat`
- `lat.md/machinery-labor.md#Hiring, morale, and comp`
- `README.md` (root)
