# Stage 2: Acquisition

`buy_machine` promises extra slots; capacity must rise and stay bound to that
machine.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Pass | `buy_machine` machinery tool |
| Reachable | Pass | Machinery registry |
| Executed | Not re-probed | runtime not re-probed |
| Effective | Pass (source) | Capacity counts delivered serviceable machines (engine/scheduler/capacity.ts:355-377) |
| Observable | Pass | Status shows `delivered`, `availableDay` (machinery.ts:706-712) |
| Settled | Pass | Machine persisted in `state.machinery.machines` |
| Repeatable | Pass | Each machine counted once per phase |

## Trace

- Tool/schema: `buy_machine`.
- Registration/availability: machinery registry.
- Handler: appends a `MachineState` and posts capital.
- Engine mutation: fleet grows.
- Scheduler/Night caller: `capacityResourcesForState` is called by
  `runScheduler` (scheduler/index.ts:684-688) and the capacity tool.
- Persisted state/invariants: unique machine ids (invariants.ts:1259-1261).
- Observation/alert: delivered/available fields.
- Ledger/NAV: purchase posts equipment/cash; machine enters NAV through
  `withRecomputedResale`.
- Source symbol: `capacityResourcesForState` in
  `src/farmbench/engine/scheduler/capacity.ts`.
- Evidence class: source-verified.

## Notes

An undelivered machine counts zero slots because `machineDelivered` is part of
the serviceable filter (capacity.ts:355-362). A laid-up or out-of-service
machine also counts zero, so the slot is bound to a working machine, not to the
purchase.
