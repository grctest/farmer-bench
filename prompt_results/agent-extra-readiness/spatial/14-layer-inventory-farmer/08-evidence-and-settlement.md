# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence that all layers are live, or do most sit at seed values?

## What the source supports (no probe run)

Under `_rerun/RULES.md` this batch is source-only; no smoke run or test was executed. Runtime behavior is **not re-probed**.

- In a default `--seed 1` year the tick moves N/P/K (nutrient uptake), moisture, compaction, pH, OM, spray deposit and damage; `emergence01`, `weedSeedbank01` and the six `q*` rasters stay at seed values, and `gddAccum` accumulates with no reader (`03-advancement.md`, `07-live-caller.md`).
- The agent's evidence surface is thin: `get_grid_status` returns zone/field moisture means and checksums, plus persisted layer names and dirty chunk ids, but no layer values and no quality channels (`src/farmbench/tools/registry/grid.ts:134-256`). `get_field_status` reports scalar field soil, not grid rasters.
- Settlement: `qDay` (not the `q*` rasters) reaches `state.gridQuality`, which only whole-field settlement and the explain view read; zoned settlement ignores it (see prompt 11). No settlement path reads the inert layers.
- So a seeded year would show checksums changing (because some layers change) while most of the declared inventory is static, and the agent cannot tell which from observation.

## Verdict

**FAIL for observability, partial for liveness.** The inventory is allocated, hashed and persisted, but a third of it is inert by default and none of it is inspectable layer-by-layer through the tool surface.
