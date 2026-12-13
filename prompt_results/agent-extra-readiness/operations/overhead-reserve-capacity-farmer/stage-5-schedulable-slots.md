# Stage 5 - Schedulable slots

Two published helpers exist; only one is on the dispatch path.

## `crewSlotsAfterReserves` (live)

`src/farmbench/engine/scheduler/capacity.ts:685-693`. Returns `{ crewHours, slots: crewHours > 0 ? effectiveCrew : 0 }`. Callers: scheduler dispatch (`index.ts:735`), `get_action_capacity` (`registry/scheduler.ts:214`), `capacityTruthView` (`capacity.ts:993`), work-order activation (`registry-work-order-activation.ts:1027`).

## `schedulableCrewSlots` (no internal caller)

`capacity.ts:700-713`: `max(1, effectiveCrew - 1)` whenever a positive reserve is held. Its only references are public barrel re-exports (`public/engine.ts:803`, `public/engine-operations.ts:142`); `grep` finds no caller in `src/farmbench` outside those exports. It also disagrees with the live helper: `crewSlotsAfterReserves` keeps **all** crew slots while hours remain, while `schedulableCrewSlots` always drops one. The docs' claim that it "converts resources into schedulable slots" (`lat.md/scheduler.md#Capacity`) is therefore advisory, not the dispatch truth - finding F2.

## Machine/truck bound

`availableSlotsFor(resources, usedMachines, usedOperators, crewSlots) = max(0, min(machines - usedMachines, crewSlots - usedOperators))` (`capacity.ts:668-683`) is the one dispatch formula, used at `index.ts:1253`, `:1322`, `capacity.ts:878`, `:927`, `:1003`. The truck bound is enforced separately in the dispatch loop (`index.ts:821-826`, `:1242-1247`). `schedulableCrewSlots` takes neither machines nor trucks, so it enforces no such cap.

## Fix

Delete `schedulableCrewSlots` or redefine it in terms of `crewSlotsAfterReserves` + `availableSlotsFor`, so there is one slot truth.
