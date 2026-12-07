# Stage 4 - Crew-hour slots

Does `availableCrewHours` bound how many operator slots bind in a phase?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `availableCrewHours` in the payload. |
| Reachable | Yes | `crewSlotsAfterReserves` (capacity.ts, 620-628) and dispatch (index.ts, 759-766). |
| Executed | Yes | Per tick and per capacity call. |
| Effective | Yes | `slots = crewHours > 0 ? effectiveCrew : 0` (627); dispatch uses `bookingCrewSlots` (766). |
| Observable | Yes | `schedulableCrew`. |
| Settled/durable | N/A | Per-phase. |
| Repeatable | Yes | Deterministic. |

## Trace

- **Definition:** `capacity.ts#availableCrewHours` (572-584): `max(0, round(crewHours - reserveShare))`.
- **Roster/parlor:** `crewHoursAfterReserves` (591-607) subtracts the rostered duty reserve and parlor milking hours.
- **Slots:** `crewSlotsAfterReserves` (620-628).
- **Dispatch:** `index.ts` 759-773 caps `availableSlots` by `bookingCrewSlots - boundOperatorIds`.
- **Engine mutation:** none directly; it limits order binding.
- **Source symbol:** `src/farmbench/engine/scheduler/capacity.ts#availableCrewHours`.
- **Evidence class:** source-verified.

## Result

Functional. Hours bind slots: when the reserve consumes the window's hours, `slots` collapses to 0 and dispatch queues instead of binding (`index.ts`, 776-778). The reserve reduces hours, not headcount, as documented.
