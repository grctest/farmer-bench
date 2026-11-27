# Stage 2 — Acquisition

## Question

Does `buy_machine` actually raise binding capacity, and does that capacity stay bound to the delivered machine?

## Intended contract (docs)

`lat.md/machinery-labor.md#Acquisition and auctions` (line 41) names `buyMachine` / `sellMachine` for ownership and `MACHINE_LAY_UP_NOTICE` for seasonal lay-up. `lat.md/scheduler.md#Capacity` (lines 27–29) and `#Crew capacity caveat` (line 65) state that "hiring or buying kit raises binding capacity" and that `capacityResourcesForState` derives real slots from the serviceable fleet. `lat.md/finance.md#Ledger` requires every movement to be a balanced posting.

## What works

- `buy_machine` (`src/farmbench/tools/registry/machinery.ts:225`) is reachable and functional. probe1 bought a used `utility_tractor_75` (`used: true`, cost 1,470,000) and observed: machine count 10→11, `get_action_capacity.machines` 10→11, `get_observation.capacity.machineSlots` 10→11, cash 10,000,000→8,530,000, ledger postings 1→3 (`equipment` debit / `cash` credit at lines 393–410), new machine `M-BOUGHT` condition 58 / 2,000 engine hours, delivered immediately (used lead time 0 at line 271).
- The extra slot is genuinely bound to the fleet: `capacityResourcesForState` (`src/farmbench/engine/scheduler/capacity.ts:55-77`) counts `machine.condition > 0 && !outOfService && !grounded && delivered`, and the scheduler subtracts bound machines from that count (`src/farmbench/engine/scheduler/index.ts:326-332`). When probe1 grounded `M-BOUGHT`-style state by setting `condition: 20` on a tractor, slots fell 11→10; when it set `outOfService: true` with `condition: 60`, slots also fell to 10, and `get_action_capacity` reported 10.

## What is broken or missing for an AI agent

- **The documented `buyMachine` helper has no live caller.** `src/farmbench/engine/equipment-acquisition.ts#buyMachine:7` and `#sellMachine:26` are named in `lat.md/machinery-labor.md#Acquisition and auctions`, but a source-wide grep finds no production caller for either — `buy_machine` duplicates their logic inline (`registry/machinery.ts:268-414`). The file header says `// @intentional-unwired`, so behavior is correct but the documented seam is dead code.
- **A bought machine's promised slot is not durable.** Once worn below 40 or marked out of service, the slot silently disappears with no finance posting and no notice of its own (stages 4 and 7); the agent sees only the paused-order alert.

## Fix

1. Route `buy_machine` through `buyMachine` (`equipment-acquisition.ts:7`) so the documented helper has a live caller, or remove it from `lat.md/machinery-labor.md#Acquisition and auctions`.
2. When a purchased machine later grounds, emit the machine-level notice and cost proposed in F1 so the "promise" of a slot is traceable to the event that removed it.

## Evidence citations

`src/farmbench/tools/registry/machinery.ts#buy_machine:225,268-414`, `src/farmbench/engine/equipment-acquisition.ts#buyMachine:7`, `#sellMachine:26`, `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState:55-77`, `src/farmbench/engine/scheduler/index.ts:326-332`; `--seed 1` `probe1.ts` (`snapshots[0..1]`, `groundingProbe`), `probe6.ts` (`totalTools`).
