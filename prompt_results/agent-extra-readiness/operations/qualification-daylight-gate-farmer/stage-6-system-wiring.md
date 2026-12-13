# Stage 6 - System wiring

`src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` (`index.ts:2207`).

## Wiring verified

- The system is named `scheduler` (`:2211`) and is registered in the standard system set (`src/farmbench/engine/systems.ts:172-181`).
- Per tick it derives `resources` once (`capacityResourcesForState`, `:2219-2223`), optionally adds chore reserve (`:2224-2232`), computes `capacity = phaseCapacity(completedClock, resources)` (`:2233`), runs Night automations (`:2234-2241`), the paused/overdue carry-over pass (`:2268-2418`), and finally `runScheduler(working, capacity.fieldHours, completedClock, resources, ...)` (`:2451-2460`).
- `runScheduler` is where `operatorQualifiedForOperation`, `selectNextQueuedOrder`, truck slots, crew-hour budget and reserve all bind (`:734-742`, `:1228-1350`, `:1627-1830`).

## What works

The gates are wired into the live tick, not a parallel readout: the same `capacity.fieldHours` and `bookingCrewSlots` used by the capacity tool bind dispatch (comments at `:728-733`, `:2214-2218`).

## What is missing

- No wiring defect found. The only asymmetry is between the dispatch qualification gate and the booking tool's extra owner-wellbeing gate (F2 in [findings-and-fixes.md](findings-and-fixes.md)).
