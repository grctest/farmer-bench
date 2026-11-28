# Stage 4 — Producer system

**Status: WORKS.** Agronomy writes a real state mutation each tick. *Evidence: source-verified.*

`src/farmbench/engine/agronomy.ts#createAgronomySystem` (775) runs per tick; at 966-970 it
computes `trafficable` from flood/soil/tile/override and writes it into the updated field
at 1058. The `systems.ts#createStandardSystems` assembly (186) registers it after
scheduler. Live chain: `runTick:99-101` → `createAgronomySystem().run` → field mutation.
*source-verified.*

The producer is not advisory-only: the field's `trafficable` bit changes and persists into
state, where observation later reads it. No defect at this stage.
