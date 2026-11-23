# Stage 4 — Crew-hour slots

## Question

Does `availableCrewHours` bound how many operator slots bind in a phase?

## Intended contract (docs)

`lat.md/scheduler.md#Capacity`: "`availableCrewHours` and `schedulableCrewSlots` convert resources into schedulable slots." A reader of that section would expect `availableCrewHours` to be the hours budget that limits how many operators can be dispatched in a phase.

## What works

- `availableCrewHours` is correctly implemented: `src/farmbench/engine/scheduler/capacity.ts:193-205` returns `max(0, crewHours − reservePhaseShareHours(reserve, windowHours))` rounded to milliseconds. At seed 1 opening it is `5.66h` (raw `6h` less `0.34h` reserve); after hiring two workers it is `17.41h` (`probes/out-orientation.json`, `probes/out-crew-slots.json`).
- It is published on the public API surface (`src/farmbench/public/engine-operations.ts:134`, `src/farmbench/public/engine.ts:311`, `src/farmbench/api-manifest.json:274`) and surfaced by the tool (`registry/scheduler.ts:214`).

## What is broken or missing for an AI agent

- **No engine/authoring caller consumes it.** A `grep` over `src/` for `availableCrewHours` finds only its definition (`capacity.ts:193`), two barrel re-exports, the API manifest, and the single tool readout (`registry/scheduler.ts:214`). There is no call in `engine/scheduler/index.ts`, `engine/systems.ts`, `runner/dispatcher.ts`, or any tool handler that mutates state. It is a published metric that cannot change a decision — exactly the "metric that cannot change a decision is a finding" case in the audit prompt.
- **The dispatch path is slot-count based, not hours based.** `runScheduler` bounds by `effectiveResources.crew − boundOperatorIds(...)` (`:326-332`, `:687-696`) and `resumeWeatherPausedOrders` uses `resources.crew − usedOperatorIds.size` (`:757`). With `availableCrewHours = 17.41` and `schedulableCrew = 2`, the tool reports hours that imply ample capacity, yet the booking gate holds one slot back and auto-dispatch binds three — the number has no causal link to bindings (`out-crew-slots.json`).
- **Booking uses `schedulableCrewSlots`, not `availableCrewHours`.** `activateOperationWorkOrder:700-714` derives a slot integer from the reserve via `schedulableCrewSlots`; the reserve-adjusted hours value is never part of that decision. So the two documented "schedulable" conversions disagree about what they mean and only one is live.

## Fix

1. Make `availableCrewHours` the actual per-phase hours budget: in `createSchedulerSystem` (`scheduler/index.ts:1126-1146`), replace the ad-hoc `dispatchHours` expression with `availableCrewHours(capacity, resolveOverheadReserveHours(state, options.resources))`, giving the published helper a live engine caller and a causal effect on settlement.
2. If the intended contract is slot-count only, delete `availableCrewHours` from the scheduling docs and barrels (or mark it explicitly `readoutOnly`) so agents do not treat it as a binding limit; keep `schedulableCrewSlots` as the single source of truth.
3. Add a test that changes `availableCrewHours` (via reserve) and asserts a different number of progressed hours or bound orders; today no such test exists.

## Evidence citations

`src/farmbench/engine/scheduler/capacity.ts:193-205`, `src/farmbench/tools/registry/scheduler.ts:214`, `src/farmbench/engine/scheduler/index.ts:326-332,687-696,757,1126-1146`, `src/farmbench/public/engine-operations.ts:134`, `src/farmbench/api-manifest.json:274`; `--seed 1` probes `out-crew-slots.json` (`availableCrewHours 17.41`, 3 operators bound) and `out-orientation.json` (`6 → 5.66`).
