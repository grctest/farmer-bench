# Stage 2 — Patch discipline

## Contract

Structured and legacy patch forms must be disjoint and identical rewrites must not churn the archive.

## Implementation and live-caller chain

`parseMemoryPatch` (`memory.ts:351-533`) rejects combining `patch` with legacy `section/value/deleteSection/scratchpad` (`:381-414`) and rejects `confirm_delete` without a structured patch (`:415-421`). `applyMemoryPatch` archives only on `previousValue !== patch.value` (`:554`) or `JSON.stringify` inequality (`:600-603`).

## Evidence

- **runtime-probed:** structured+legacy conflict → `ok:false`; legacy-only → `ok:true`; identical rewrite produced no archive entry.

## Verdict

**Works.** No finding.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
