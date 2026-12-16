# Stage 2 — Patch discipline

Question: are structured and legacy patch forms disjoint, and does an identical rewrite create no archive churn?

## What works

- `src/farmbench/engine/memory.ts#parseMemoryPatch` rejects a structured `patch` combined with `section`, `value`, `deleteSection` or `scratchpad`, rejects `confirm_delete` without a structured patch, rejects `scratchpad` mixed with section updates/deletion, requires `section` and `value` together, rejects update+delete, and rejects an empty patch (source-verified, lines 349–538).
- Unknown fields are rejected, section/value types are validated, and the published character limits are enforced.
- `applyMemoryPatch` archives only on a real change: legacy compares strings, structured compares `JSON.stringify`, so an identical rewrite creates no archive entry (lines 557–626).

## What is broken or missing

- Nothing at this stage.

## Evidence

- Source-verified: `memory.ts` lines 349–538, 557–626.
