# Stage 2 — Allocation

**Verdict: PASS.** Every name in `LAYER_NAMES` receives a `Float32Array`, and every `QUALITY_CHANNELS` entry receives a running-day accumulator.

**Doc intent.** `lat.md/spatial-realism.md#Grid truth`: "18 SoA float layers … plus per-tick weights and six running-day accumulators"; `[[src/farmbench/engine/spatial/layers.ts#allocFieldGrid]]` "allocates storage".

**Source-verified chain.** `LAYER_NAMES` (`src/farmbench/engine/spatial/layers.ts:36-55`) holds 18 names; `QUALITY_CHANNELS` (`:23-30`) holds 6. `allocFieldGrid` (`:97-129`): `for (const name of LAYER_NAMES) layers[name] = new Float32Array(grid.cells)` (`:106-108`), then `for (const channel of QUALITY_CHANNELS) runningDayQ[channel] = new Float32Array(grid.cells)` (`:116-118`), plus `tickWeight`, `tickWeightThermal` and `qDay.fill(1)` (`:122-125`). Geometry comes from `createGridRef` → `gridGeometryFor` (`grid.ts:49-96`), the single authority. Live allocation caller: `ensureFieldGrid` (`grid-tick.ts:375-439`) → `allocFieldGrid` at `:409`, called from `applyGridTickToState` (`:826`). `restoreGrid` (`io.ts:80-131`) reuses the same allocator at `:86`.

**Runtime-probed.** `LAYER_NAMES.count 18`, `QUALITY_CHANNELS.count 6`; `alloc.allLayersFloat32 true`; running-day arrays present for all six channels (`water`, `nutrient`, `thermal`, `pest`, `physical`, `management`) with length 1,024 for a 320 m grid at 10 m. No layer is skipped.

**Agent impact.** Allocation is not the seam to fix — this stage is genuinely live and complete, so an agent's grid always has full typed storage when realism is enabled.

**Fix.** None. Keep `allocFieldGrid` as the single allocator; future layers must be appended to `LAYER_NAMES` so the loops cover them.
