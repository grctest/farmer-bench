# 4. Canonical order — systems invoked in documented order

**Verdict: PASS (source-verified)**

## Evidence

- `src/farmbench/engine/tick.ts:26-43` — 16 slots from `clock` through `observation`.
- `tick.ts:99-101` — `for (const system of systems) current = system.run(current, systemContext)`.
- `tick.ts:130-149` — `validateSystemOrder` rejects unknown, duplicate or out-of-order systems.
- `src/farmbench/engine/systems.ts#createStandardSystems` is the production assembler (`lat.md/simulation.md#Tick ordering`).

## What works

- The order is iterated on every tick and validated for ordering.

## What is broken or missing for an AI agent

- Set-completeness is opt-in (FC-01).

## Fix

- Apply FC-01.

