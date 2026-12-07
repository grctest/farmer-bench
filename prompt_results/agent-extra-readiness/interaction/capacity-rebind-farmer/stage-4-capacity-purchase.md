# Stage 4: Capacity purchase

Buy a machine or hire crew via a tool; does the state mutation persist and
become visible to the capacity computation?

**Verdict: Functional.**

| Field | Evidence |
| --- | --- |
| Tool/schema | `buy_machine` (`tools/registry/machinery.ts:820`), `lease_machine`, workforce hire tools |
| Registration/availability | Phase `M/A/E`; no capacity prerequisite |
| Handler | Machinery purchase / labour hire handlers |
| Engine mutation | Appends `MachineState` to `state.machinery.machines`; adds employed worker records |
| Scheduler/Night caller | Next `runScheduler` tick recomputes resources |
| Persisted state/invariants | Persisted in `FarmState`; validated at Night |
| Observation/alert | Next `get_action_capacity` shows the higher counts |
| Ledger/NAV | Purchase/hire posts cash and asset/expense entries |
| Source symbol | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`, `src/farmbench/tools/registry/machinery.ts#buy_machine` |
| Evidence class | source-verified |

## What works

- Purchases mutate the exact arrays `capacityResourcesForState` reads, so there
  is no separate enable flag to forget.
- A machine must be delivered and serviceable to count
  (`capacity.ts:355-362`), so a purchased-but-undelivered unit does not mint a
  slot.

## What is broken or missing

- Nothing at this stage.

## Fix

None.
