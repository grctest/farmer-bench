# Stage 6 — Soil interaction (v4)

**Works.** Soil class reaches yield through `soilClassYieldMultiplier` (used at `engine/crop-completion.ts:427`), and class/stone/compaction are now visible in field status (V-01). Compaction uplift and stress reweighting remain wired at settlement.

**Still broken.** V-10: `limeStaleStatus` is read only by the observe tool (`tools/registry/observe.ts:42,966`) and never reaches settlement (comment at `engine/crop-completion.ts:495`). V-11: `stoneDamageProbability` remains a harvest-time, root-crop-only roll, not an establishment effect. **Fix:** apply `ceilingDragRetained` in settlement and add an establishment stone roll. Source-verified, runtime not re-probed.
