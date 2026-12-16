# Stage 5 — Dirty chunks

Question: are changed chunk ids sorted and complete so a delayed replay knows what changed?

## What works

- **source-verified** `parallel/snapshot-delta.ts#computeDirtyChunks` compares base and current Float32 values with exact inequality (no epsilon), marks a chunk on any changed cell, and returns chunk ids in ascending order.
- **source-verified** `DirtyChunks` (spatial/grid.ts) is the live dirty-bit authority used by the grid tick, and `encodeFieldDelta` consumes sorted chunk ids from it.
- **committed-artifact** `tests/unit/parallel-determinism.test.ts:91` asserts `computeDirtyChunks` behavior.

## Gaps

- **No live caller:** `computeDirtyChunks` is referenced only by its own module and `tests/unit/parallel-determinism.test.ts` (grep). The live path uses `DirtyChunks` directly, so this helper is a parallel reimplementation of dirty detection, not the authority.
- Exact inequality means a NaN change is detected only if it propagates (`NaN !== NaN` is true, so it dirties - fine), and a chunk whose cells change back to their original value between calls is not dirty (correct for a diff, but not for a history).

## Fix

- Either use `computeDirtyChunks` in the snapshot-delta path or delete it and keep `DirtyChunks` as the single authority.
