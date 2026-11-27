# Stage 4 — Producer system

## Question

Does `createAgronomySystem` write the trafficability that the scheduler consumes, and when?

## Intended contract (docs)

`lat.md/crops.md:17` says `src/farmbench/engine/agronomy.ts#createAgronomySystem` runs the per-tick field pass. `lat.md/simulation.md#Tick ordering:14-17` places agronomy as a tick system; `lat.md/precision-agronomy.md` and `lat.md/land-water.md:27` tie tile drainage to trafficability and waterlogging. Nowhere do the docs say the produced value is one tick stale for the scheduler.

## What works

- `src/farmbench/engine/agronomy.ts#createAgronomySystem:503-510` is a registered `TickSystem` named `'agronomy'`; it resolves climate/weather for the completed clock (`:512-524`) and maps every field (`:545`).
- The producer computes `trafficable` from fresh soil plus flood/tile state at `:809-819` (`!floodActive && (isTrafficable(cropNutrients.soil) || tileReopensField(...))`) and commits it into the returned field at `:921-922` (`soil: erodedSoil, trafficable,`). This is a real state mutation, not a notice.
- Live caller chain: `src/farmbench/engine/systems.ts#createStandardSystems:162-168` pushes `createAgronomySystem(10, ...)`; `facade.ts#endPhase:256,281` / `dispatcher.ts#createSession:414` → `phase-advance.ts:105` → `runTick` invoke it every phase.

## What is broken or missing for an AI agent

- The write happens **after** the scheduler has already run (canonical index 4 vs 3). The producer's output is therefore invisible to that tick's consumer; it becomes the "fresh" value only at the next phase boundary.
- `trafficable` is a single mutable boolean with no timestamp or source record on `FieldState` (`src/farmbench/engine/state/field-state.ts:34`). An agent cannot tell whether `true` came from today's soil pass, a tile reopening, or the initial `trafficable: true` fixture (`scenario.ts:397`).
- The flood path is decisive: `floodActive` forces `trafficable = false` in the same tick (`:809-810`), but the scheduler cannot see it. The `--seed 1` probe confirms `fieldBefore: true → trafficableAfterAgronomy: false` while `canonicalSchedulerSaw: true`.

## Fix

1. Keep the write at `agronomy.ts:921-922` but move the system ahead of the scheduler per [stage 2](02-canonical-order.md); add a `trafficableSetAtTick` (or bounded `trafficHistory`) field on the field seam so provenance is observable.
2. Add a unit test asserting that an active flood event flips `field.trafficable` to `false` in the same `runTick` call that contains the scheduler, and that the scheduler pauses the order (this is the exact [stage 6](06-same-tick-dependency.md) probe, promoted to a regression test).

## Evidence citations

`src/farmbench/engine/agronomy.ts#createAgronomySystem:503-510,809-819,921-922`; `src/farmbench/engine/state/field-state.ts:34`; `src/farmbench/engine/scenario.ts:397`; `src/farmbench/engine/systems.ts:162-168`; probe `probe-seam.ts.out.sameTickCase`; `lat.md/crops.md:17`, `lat.md/land-water.md:27`.
