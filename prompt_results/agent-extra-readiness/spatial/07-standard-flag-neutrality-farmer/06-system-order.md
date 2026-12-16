# Stage 6 — System order

Question: is `CANONICAL_SYSTEM_ORDER` unchanged and does no flag add or drop a system?

## What works

- **source-verified** `tick.ts#CANONICAL_SYSTEM_ORDER` is a frozen constant of sixteen slots
  (tick.ts:26-43) and `runTick` validates the supplied set against it
  (`validateSystemOrder`, `assertSameSystemSet`, :104-215).
- **source-verified** `engine/systems.ts#createStandardSystems` assembles the twelve physics
  systems from catalog options; no run-config flag feeds it (run config affects options like
  catalog-backed systems, not the system set), so a spatial flag cannot add or drop a tick system.
- **source-verified** the facade asserts the exact expected names every phase (`endPhase`).

## Gaps

- None found for the system set. (Opt-in behavior changes - reserved kernels, LOD enforcement, shard parity - happen *inside* systems, which is why they are hash-changing only through their effects.)

## Fix

None.
