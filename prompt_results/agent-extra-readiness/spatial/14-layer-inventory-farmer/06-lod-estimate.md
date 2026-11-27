# Stage 6 — LOD estimate

**Verdict: PASS.** The estimate count is a pre-allocation sizing number; it equals the true array count, and the documented divergence is with the bench, not the inventory.

**Doc intent.** `lat.md/spatial-internals.md#Level of detail`: `GRID_ESTIMATE_LAYERS` supplies the pre-alloc layer count, "18 SoA layers + 6 accumulators + 3 weight/quality arrays"; `lat.md/design-decisions.md#Resource discipline` says `estimateGridMB = cells × layers × 4 / 1,048,576` with a 256 MB cap.

**Source-verified chain.** `GRID_ESTIMATE_LAYERS = LAYER_NAMES.length + QUALITY_CHANNELS.length + 3` (`src/farmbench/engine/spatial/grid-tick.ts:120-121`) = 18 + 6 + 3 = **27**. It is consumed by `estimateGridMB` through `decideLOD` (`grid-tick.ts:392-397`, `:1043`) and by the pre-alloc decision in `ensureFieldGrid` (`:388-415`). Actual `allocFieldGrid` produces exactly 18 + 6 + 3 = 27 typed arrays (`layers.ts:106-125`). The comment at `grid-tick.ts:117-118` names the real divergence: "Bench docs count logical layers differently" — `scripts/bench/parallel-bench.ts:363` calls `estimateGridMB(cells, 12)`. The LOD decision at the default cap is 1 m either way; only tight caps downgrade.

**Runtime-probed.** `GRID_ESTIMATE_LAYERS 27`; allocation confirmed for all 18 layers and six channels. No `bun scripts/bench/tick-bench.ts` probe (bun absent) — no timing claim made.

**Agent impact.** No functional gap: the estimate cannot silently under-allocate. A downgrade emits `GRID_LOD_DOWNGRADE` into the Morning briefing (`grid-tick.ts:836-848`, `:123-124`), so fidelity loss is not silent.

**Fix.** None required. Optionally clarify the code comment to name the bench's 12-layer estimate explicitly rather than "bench docs".
