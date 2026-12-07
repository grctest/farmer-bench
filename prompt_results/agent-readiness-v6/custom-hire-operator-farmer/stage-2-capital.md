# Stage 2 — Capital

Tools: `buy_machine`/`lease_machine`, `refuel`, `schedule_maintenance`, `repair_machine`, `manage_shop` (`due`/`order`/`open`/`complete`/`status`). Setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Tools registered in machinery/shop/finance groups | source-verified | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`; `shop.ts#shopToolEntries` |
| Reachable | Cash/financing, fuel reserves, parts/bay availability | source-verified (design) | `lat.md/machinery-labor.md` |
| Executed | `buyMachine`/`leaseMachineCostCents`/`completeRepairJob` are real engine functions | source-verified | `src/farmbench/engine/equipment-acquisition.ts#buyMachine:53`, `#leaseMachineCostCents:107`; `src/farmbench/engine/shop.ts#completeRepairJob:407` |
| Effective | Wear and fuel consume machine state at Night | source-verified | `src/farmbench/engine/machinery.ts#applyMachineWear:276`, `#machineFuelBurnL:1458` |
| Observable/recoverable | Machinery status, maintenance due, repair readiness | source-verified | `machinery.ts` tool entries |
| Settled/durable | Purchases post capital; shop jobs settle | source-verified (design) | `lat.md/finance.md` |
| Repeatable/economical | A second machine/service cycle possible; payback unproven | not re-probed | — |

## Trace

- **Tool/schema:** acquisition, refuel, maintenance scheduling, repair, shop actions.
- **Registration/availability:** phase-gated (`M/A/E`/`E` per action).
- **Handler:** registry handlers → equipment/shop engine.
- **Engine mutation:** fleet state, fuel, wear, shop jobs.
- **Scheduler/Night caller:** Night wear and fuel burn; maintenance execution at Night per scheduler.
- **Persisted state/invariants:** machine physics bounded (`foundation-seams.ts#MACHINE_PHYSICS_BOUNDS`).
- **Observation/alert:** machinery status and due maintenance.
- **Ledger/NAV:** machine resale value in NAV via `withRecomputedResale` (loss-making on wear).
- **Source symbol:** `src/farmbench/engine/equipment-acquisition.ts#buyMachine`, `src/farmbench/engine/shop.ts#completeRepairJob`.

## Verdict

Technically functional on read evidence. No capital-stage defect established; whether maintenance actually executes at Night was not runtime-verified.
