# Before/after import graph

The "after" column is a **proposed** graph; nothing was applied. Only the relevant edges are shown.

## Current (source-verified / runtime-probed)

```
engine/livestock/call-vet.ts ──(type import)──> tools/registry-types.ts     [arch FAIL; module orphan]
engine/crop-quality.ts      ──(value import)──> engine/forage.ts             [part of 71-module SCC]
engine/forage.ts            ──(value import)──> engine/crop-quality.ts       [cycle closes]
engine/forage.ts            ──(value import)──> engine/forage-constants.ts   [leaf exists, partial]
engine/*  (71 modules)      ──cyclic──> engine/*                            [cycles FAIL]
src/**    backup scan: only  src/**/*  with regex lacking "-tmp"            [5 tracked artifacts escape]
```

Layer order (documented, `scripts/check-architecture.ts#LAYER_ORDER`):
`core < catalog < engine < {tools, runner} < {providers, season} < cli/public`, with `persistence` and `validity` as cross-cutting leaf-only consumers. Only the engine hop is enforced.

## Proposed (not applied)

```
engine/livestock/call-vet.ts ──> engine/livestock/tool-result-types.ts (new local leaf)
engine/livestock/call-vet.ts ──> (wired from a livestock-care caller / barrel)
engine/forage-constants.ts   ──> FORAGE_STORAGE, FORAGE_STORAGE_CAPACITY_KG,
                                 ForageStorageId, isForageStorageId        (definitions)
engine/forage.ts             ──> engine/forage-constants.ts                (re-export)
engine/crop-quality.ts       ──> engine/forage-constants.ts                (no import from forage.ts)
backup scan globs: src/**/*  +  tests/**/*  +  scripts/**/*
backup regex: (?:\.new|\.bak|\.orig|\.save|\.tmp|-tmp|~)$
```

Invariant: exported names remain reachable from `forage.ts`; `CANONICAL_SYSTEM_ORDER`, `standardSystemNames`, physics, and public API shape are unchanged.

## Evidence for the "before" graph

- **runtime-probed:** `bun run cycles` printed `import cycle (71 modules)` with a list including `crop-quality.ts`, `forage.ts`, `spatial/kernels.ts`, `spatial/grid-tick.ts`, `state/invariants.ts`, `finance/transfers-night.ts`.
- **source-verified:** the two-edge `forage.ts ↔ crop-quality.ts` cycle at `forage.ts:20` and `crop-quality.ts:22`.
- **source-verified / committed-artifact:** `call-vet.ts:1-12` type import; five tracked `-tmp` artifacts outside the current scan.
