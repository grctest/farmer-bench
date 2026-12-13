# Stage 4 - Crew-hour slots

`src/farmbench/engine/scheduler/capacity.ts#availableCrewHours` (`capacity.ts:616`).

## Live callers

- `capacity.ts#crewHoursAfterReserves` (`:640`) -> `crewSlotsAfterReserves` (`:691-692`) -> scheduler dispatch (`index.ts:735-742`), `get_action_capacity` (`registry/scheduler.ts:214`), `capacityTruthView` (`capacity.ts:993`), activation checks (`tools/registry-work-order-activation.ts:1027`), and `herd-work.ts:223`.

## Does it bound how many operator slots bind?

Indirectly and correctly: the scheduler converts the post-reserve hour budget into `crewHoursBudget` and apportions it across binding orders:

- `bookingCrewSlots = crewHoursBudget > 0 ? slots : 0` (`index.ts:741-742`) - a fully reserved phase books zero slots.
- Each progressing order gets `remainingCrewHours / max(1, availableSlots + 1)` field hours (`index.ts:830-834`), so total progressed hours cannot exceed the budget.
- `remainingSlots` is recomputed with `availableSlotsFor` per order (`index.ts:1253-1257`, `:1322-1327`).

## What works

The reserve reduces hours, not headcount (documented at `capacity.ts:683-685`): a one-hand farm keeps its single binding while productive hours remain. This is the documented "crew hours can overstate what is schedulable" caveat from `lat.md/scheduler.md#Crew capacity caveat`, handled by the hours apportioning rather than a slot subtraction.

## What is missing

`get_action_capacity` publishes `availableCrewHours` but not the per-order apportioned budget or the machine/operator-adjusted `dispatchSlots`; see F1 in [findings-and-fixes.md](findings-and-fixes.md).
