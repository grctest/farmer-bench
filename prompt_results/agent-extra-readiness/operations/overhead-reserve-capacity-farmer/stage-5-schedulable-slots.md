# Stage 5 - Schedulable slots

Does `schedulableCrewSlots` enforce the machine/truck-slot cap on dispatch?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | Public API barrel (`public/engine.ts`, 797; `engine-operations.ts`, 142). |
| Reachable | Yes | Exported. |
| Executed | No live caller | No call inside `src/farmbench` outside the barrels. |
| Effective | N/A | Dispatch uses `crewSlotsAfterReserves`, not this helper. |
| Observable | N/A | - |
| Settled/durable | N/A | - |
| Repeatable | Yes | Pure. |

## Trace

- **Definition:** `capacity.ts#schedulableCrewSlots(effectiveCrew, reserveHoursPerDay)` (635-648): throws on bad input; returns 0 for zero crew; returns crew when reserve <= 0; else `max(1, crew - 1)`.
- **Docs claim:** `lat.md/scheduler.md#Capacity` lists it among helpers that "convert resources into schedulable slots".
- **Live dispatch:** uses `crewSlotsAfterReserves` (`index.ts`, 759-766) and machine-bound `availableSlots` (`index.ts`, 767-773).
- **Source symbol:** `src/farmbench/engine/scheduler/capacity.ts#schedulableCrewSlots`.
- **Evidence class:** source-verified.

## Result

Partial. The helper is published but has no live caller; its own doc says new callers should use `crewSlotsAfterReserves` (633-634). Per the prompt's "published function with no caller is a defect", this is finding F11-2 (Low). The machine/truck cap is enforced in dispatch by `min(machines - boundMachines, bookingCrewSlots - boundOperators)`, not by this helper.
