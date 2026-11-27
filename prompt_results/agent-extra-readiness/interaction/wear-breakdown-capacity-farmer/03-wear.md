# Stage 3 — Wear

Persona step: after real work through `end_phase`, confirm `applyMachineWear` decays condition and capacity responds before grounding.

## Source-verified

`src/farmbench/engine/machinery.ts#applyMachineWear` is called live by:
- `src/farmbench/engine/machinery-system.ts:395` (breakdown branch) and `:416` (normal pass),
- `src/farmbench/tools/registry/inputs.ts:985` (input application through a machine),
- `src/farmbench/tools/livestock/registry-livestock.ts:1428` (dairy parlor work).

`machinery-system.ts#createMachinerySystem` runs as the `machinery` TickSystem (`systems.ts#createStandardSystems:199-202`, order after `agronomy`), consuming `order.lastProgressHours` (279) and computing `wearFactor = freezing ? COLD_WEAR_MULTIPLIER : 0.5` (382). It writes the worn machine back into `state.machinery.machines` (482–486). `machineWorkRateFactor` returns 0 below `GROUNDED_CONDITION = 40` (`machinery.ts:508`), preventing progress.

## What works / what is broken

- **Works**: wear is driven by recorded work hours, not a caller estimate; condition decays on the live machinery tick; capacity filters grounded machines.
- **Broken / missing**: no runtime wear-accumulation probe was run (blocker: generating real work hours through the scripted driver would require a multi-phase run with prepared work orders; a synthetic `engineHours` injection would not exercise `applyMachineWear`). The claim that condition crosses the grounding threshold through ordinary work is **source-verified** (wear call sites + threshold constant) but not probe-observed here.
- **Fix**: add a focused test that drives one work order for enough hours to cross `GROUNDED_CONDITION`, asserting condition decay and `machineGrounded === true` after the machinery tick; no source change required unless the test fails.
