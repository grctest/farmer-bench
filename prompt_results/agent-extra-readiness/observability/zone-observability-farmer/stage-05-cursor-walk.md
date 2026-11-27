# Stage 5 — Cursor walk

**Claim under test:** page through a large set and confirm every cell appears exactly once, in a stable order.

**Source-verified.** `src/farmbench/engine/zone-observability.ts#paginate` lines 42–51 uses `safeCursor + sliced.length` as the next cursor, so consecutive pages are contiguous and non-overlapping. The same helper is used by the grid tool (`tools/registry/grid.ts` line 170) and herd-detail tool (`tools/registry/foundation.ts` line 538), both of which sort their source rows before paging (grid/foundation call sites build a deterministic ordered array), giving a stable walk.

**Runtime-probed.** A 60-row synthetic set (`r0`…`r59`) was walked with `cursor = 0`, `limit = 10` until `nextCursor === null`: **6 pages**, **60 seen**, **60 unique**, first `r0`, last `r59`, and `seen[i] === 'r'+i` for all i. No cell dropped or duplicated.

**Verdict:** PASS — cursor math runtime-probed correct. (The probe used a synthetic array, not a live grid raster; live tool paging was not invoked.)
