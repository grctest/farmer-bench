# Wear-breakdown capacity farmer — audit index

Persona: an AI agent running a fixed-seed (`--seed 1`) season, buying kit, watching `get_action_capacity`/`get_machinery_status`, working the fleet through `end_phase` and work orders, then repairing with `repair_machine`/`manage_shop`. The lens is whether fleet condition, breakdown grounding, lay-up and repair delay rebind dispatch capacity and post finance.

## Overall verdict: PARTIAL — wear/breakdown/repair are live and visible; capacity does not fully rebind (one phantom machine slot), and a grounding notice lacks an enabling tool

`applyMachineWear`, `rollBreakdown` and `machineGrounded` are live in the machinery tick and the scheduler/capacity gates. A runtime probe grounding all 10 seed-1 machines still reported `get_action_capacity.machines === 1` because `capacityResourcesForState` applies `Math.max(base.machines, serviceable.length)` with a default base of 1. `MACHINE_GROUNDED` is emitted by the machinery system but has no `enablingTool` mapping in the notice slice.

Evidence classes: **source-verified** (symbols/caller chains) and **runtime-probed** (seed-1 Node 26 type-stripping + Bun I/O shim; no Bun binary). No multi-day wear accumulation season was run.

## Stage documents

`01-orientation.md` … `08-evidence-and-settlement.md`, plus `findings-and-fixes.md`.

## Design docs read

`README.md`; `lat.md/machinery-labor.md#Machinery wear`, `#Acquisition and auctions`; `lat.md/scheduler.md#Capacity`; `lat.md/tools.md#Observations`. No `plans/`, `deferred/` or test-doc folders were read.
