# Stage 6 — Mitigation

Question: can the agent warm, refuel or avoid cold starts, and does it change outcomes?

## What works

- **source-verified** winter diesel is a machine field (`winterDiesel`) that zeroes
  `coldStartFailureRisk` when true; fuel quality uplift also enters the wear factor.
- **source-verified** lay-up (`lay_up_machine`, `applyMachineLayUp`) exempts machines from
  some cold exposure, and `draw_machine_from_layup` returns them to service.
- **source-verified** the agent can avoid cold work by scheduling around `workWindowForDay`
  and the frozen-ground trafficability gate, and can refuel through `refuel_machine` /
  `refuel_tank`.

## Gaps

- There is no warm-up / heated-shed action, and no tool that switches a machine to winter
  diesel: it is a field the agent cannot set through the public surface (it arrives with a
  fuel purchase or opening state). So the main mitigation is not directly reachable.
- The cost of winter diesel versus summer diesel is not priced anywhere in the fuel quote.

## Fix

- `src/farmbench/tools/registry/machinery-logistics.ts`: add a `winterize_machine` action
  that charges a published blend cost and sets `winterDiesel: true` until spring.
- Price the blend in `src/farmbench/engine/fuel-pricing.ts` so the mitigation has a real trade-off.
