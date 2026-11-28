# Stage 6 — Rotation memory

**Works (source-verified).** Quality-relevant nitrogen and timing decisions persist in field/state rather than being discarded between passes:

- `src/farmbench/engine/crop-nutrients.ts:125` documents the response surface that feeds `maltingBarleyQuality`'s 9-12.5% acceptance band.
- `src/farmbench/engine/state/foundation-seams.ts:230` records nitrogen state that "survives across split fertilize passes so the ... maltingBarleyQuality" decision is remembered.
- `crop-completion.ts:1816-1823` persists the computed quality at harvest, and the sale reads that report (`markets-specialty.ts:1423-1468`).

So the agent's earlier nitrogen/timing choices are observable through the persisted quality report and change the price realized at sale. `lat.md/crops.md#Crop quality and rotation memory` is the design authority.

**Broken / missing.** No rotation-memory defect within this lens; general nitrogen math is explicitly out of scope.

**Fix.** None.

Grounding: `lat.md/crops.md#Crop quality and rotation memory`, `lat.md/crop-operations.md`, `lat.md/state-model.md`.
