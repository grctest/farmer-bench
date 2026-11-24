# Stage 2 — Capital (v4)

## Intended behavior

`prompts/26-custom-hire-operator-farmer.md` §3.2 asks for `buy_machine`/`lease_machine`, fuel tank and bulk buys, `schedule_maintenance`, `manage_shop` parts and repair jobs.

## Current state

**Works (source-verified, runtime not re-probed).** Machinery purchase/lease are live with catalog lead times and factory options (`src/farmbench/tools/registry/machinery.ts:303,688` region); refuel honours bulk discounts (v3); `schedule_maintenance` is Evening-only; `manage_shop` mutates parts/repair state (F8-adjacent paths). Immediate contractor work posts real fuel and wear and advances engine hours/condition (F8).

**Broken/missing.** F13: the canonical opening still builds machines from `catalog.equipment.starting_fleet` (v3: a full ten-machine fleet), so there is no lean service-operator start and the capital payback question starts from an unrealistic endowment. F8 residual: the machine used for a hire is the first serviceable one, not capability-matched.

## Fix

Add a `custom_hire_operator` opening with 1–2 machines and reduced cash; accept an explicit `machineId` or service→capability mapping for hires.

## Verdict

Capital tools work; the opening endowment undermines the persona's payback narrative.
