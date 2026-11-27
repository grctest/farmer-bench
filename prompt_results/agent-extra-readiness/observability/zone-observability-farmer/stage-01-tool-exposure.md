# Stage 1 — Tool exposure

**Claim under test:** are the paged zone/grid/herd read tools registered, routed and callable from a fixed-seed run?

**Source-verified.** `src/farmbench/tools/registry/grid.ts` imports `paginate` and `pagingError` from `src/farmbench/engine/zone-observability.ts` (line 10) and calls `paginate(rows, cursor, limit)` at line 170; its tool description (line 88) states cells page at 25 with dirty-zone highlights. `src/farmbench/tools/registry/foundation.ts` imports `paginate` (line 49) and uses it for per-animal/per-cohort detail at line 538, with a round-budget guard note at lines 792–809 ("paginated herd detail capped at 25 items per call; use cursor"). These entries reach `TOOL_REGISTRY` through `src/farmbench/tools/registry.ts` and dispatcher routing via `src/farmbench/runner/dispatcher.ts#invokeTool`.

**Runtime-probed.** `paginate`/`pagingError` were called directly with a fixed-seed-built state context (seed `'1'`); tool invocation through the dispatcher was **not** exercised. Registration is source-verified only.

**Verdict:** PASS on registration/routing (source-verified); fixed-seed dispatcher read NOT PROBED.
