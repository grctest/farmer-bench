# Stage 3 — Lay-up action

Question: can the agent fog and store machines at a real cost?

## What works

- **source-verified** `lay_up_machine` is registered in
  `src/farmbench/tools/registry/machinery-logistics.ts:1557`; the handler refuses when cash is
  below `MACHINE_LAY_UP_COST_CENTS` (8,500), posts a balanced `repairs`/`cash` entry, sets
  `laidUp: true`, clears `layUpRequested`, records the shed id, and emits
  `MACHINE_LAID_UP`.
- **source-verified** the Night counterpart `applyMachineLayUp`
  (`src/farmbench/engine/machinery-system.ts:2423`) charges the same 8,500c and stores
  machines in a covered shed with free floor space (`coveredShedForNightLayUp`).
- **source-verified** `draw_machine_from_layup` is the inverse tool.

## Gaps

- **source-verified** `applyMachineLayUp` begins `const automatic = true;`, so the
  `layUpRequested` branch (and its `NOT_REQUESTED` notice) is dead: the Night pass lays up
  *every* idle machine each freezing night whether the agent asked or not. The agent's
  explicit request is not the trigger.
- There is no fogging/cylinder-oil step: lay-up is storage plus a flat fee, not the described
  winterisation procedure.
- The automatic pass can drain cash on machines the agent wanted to keep ready; it skips
  only out-of-service and busy machines.

## Fix

- `src/farmbench/engine/machinery-system.ts#applyMachineLayUp`: derive `automatic` from a
  run-config flag (default false) and honour `layUpRequested`, so the dead branch becomes
  live and the fee is agent-chosen.
- Add a `fog` boolean to the lay-up record and charge a separately published fogging cost.
