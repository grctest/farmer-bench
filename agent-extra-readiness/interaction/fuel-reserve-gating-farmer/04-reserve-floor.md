# Stage 4 — Reserve floor

## Question

Is `FUEL_TANK_RESERVE_L` consumed by burn, refuel or gating, or is it a dead constant?

## Intended contract (docs)

`lat.md/machinery-labor.md#Fuel and logistics` (line 17) states that `FUEL_TANK_RESERVE_L` "keeps a safety floor". The symbol comment at `src/farmbench/engine/machinery.ts:594` says "Machine tanks stay usable below 5 L: the pickup cannot reach the dregs."

## What works

- The constant is exported and typed: `src/farmbench/engine/machinery.ts#FUEL_TANK_RESERVE_L:594-595` is `5` (litres), re-exported on the public engine barrels, and the probe reads `reserveConstant: 5` / `reserveThresholdL: 5` through the live module.
- A floor-like outcome exists in a different form: the machinery tick clamps an over-burn to `fuelTankL: 0` rather than allowing a negative tank (`src/farmbench/engine/machinery-system.ts:162-169`), and a separate cold-weather notice reads `fuelTankL` at line 752.

## What is broken or missing for an AI agent

- **Zero production callers.** A repository-wide search finds `FUEL_TANK_RESERVE_L` only at its definition in `src/farmbench/engine/machinery.ts:595` (plus this audit's probe import); no burn, refuel, gate, invariant or observation code reads it. The documented "safety floor" is dead.
- **The actual dry test is a 0 L threshold, not 5 L.** `src/farmbench/engine/machinery-system.ts:162` is `if (tankBefore < burnL)`, so a machine with 4 L of diesel is allowed to start a full 5.5-hour till pass. Seed-1 probe: `refuel {litres: 4}` → `fuelTankL: 4`; activate till → first tick `lastProgressHours: 5.497415…`, `tank: 0`, `status: paused_operator`, `progressPct: 86.4`. A tank already below the published reserve was consumed to empty before anything paused.
- **`refuel` never applies the reserve either.** `src/farmbench/tools/registry/machinery-logistics.ts:224-233` computes `space = capacity - tankBefore` with no reserve term, so a `refuel` of 4 L is accepted as a valid 4 L tank. The agent can be lulled into thinking 4 L is operational.
- **No reserve information is surfaced.** `get_machinery_status` reports `fuelTankL`/`fuelCapacityL` but no reserve or usable-litres figure, and `buildObservation` has no fuel view (stage 1).

## Fix

1. Consume the constant in the dry gate: at `src/farmbench/engine/machinery-system.ts:100-110,160-171`, refuse/deny progress when `tankBefore < burnL + FUEL_TANK_RESERVE_L`, or clamp usable litres to `tankBefore - FUEL_TANK_RESERVE_L` and emit a `FUEL_RESERVE_REACHED` notice/pause reason.
2. Have `refuel` (`src/farmbench/tools/registry/machinery-logistics.ts:224-233`) treat the reserve as a warning threshold and return `lowReserve: tankBefore + fill <= FUEL_TANK_RESERVE_L + expectedBurn` so the agent knows a 4 L refill is not enough.
3. Publish `fuelReserveL`, `usableL` and a below-reserve alert in the observation fuel view (stage 1 fix).

## Evidence citations

`src/farmbench/engine/machinery.ts#FUEL_TANK_RESERVE_L:594-595`; `src/farmbench/engine/machinery-system.ts:100-110,160-171,189-201`; `src/farmbench/tools/registry/machinery-logistics.ts:224-233`; `lat.md/machinery-labor.md#Fuel and logistics:13-17`; probes `fuel-probe.out2.json` fields `stage45.refuel4`, `stage45.reserveThresholdL`, `stage45.ticks[0]`, `stage45.pausedOrder.progressPct`; static grep: `FUEL_TANK_RESERVE_L` appears once in `src/` (definition only).
