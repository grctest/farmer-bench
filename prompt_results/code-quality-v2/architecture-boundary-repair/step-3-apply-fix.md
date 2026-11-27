# Step 3 — Apply the sanctioned fix (before/after import graph)

Describe the exact relocation/context injection; do not apply it.

## Before (source-verified current graph, excerpt)

```
crop-quality.ts
  └─(value import, line 22: FORAGE_STORAGE)──► forage.ts
                                                   │
  forage.ts ──(value import, line 20: harvestQualityOverlay)──► crop-quality.ts
                                                   ▲
                                                   └──── closes a 2-module SCC

larger SCC (71 modules, runtime-probed) includes:
agronomy.ts → crop-completion.ts → crop-operations.ts → crop-haul.ts
            → state/invariants.ts → agronomy.ts
```

`lat.md/design-decisions.md:77` claims this graph is acyclic.

## After (proposed — not applied)

Two sanctioned options, in preference order:

**Option A — relocate the leaf constant.** Move `FORAGE_STORAGE`, `FORAGE_STORAGE_CAPACITY_KG`, `ForageStorageId` and the `isForageStorageId` guard from `src/farmbench/engine/forage.ts:101-137` into a new dependency-free leaf `src/farmbench/engine/forage-constants.ts` (pattern: existing leaves `lease-shared.ts`, `livestock-constants.ts`, `labour-ramp.ts`, `compliance-constants.ts`, all present and source-verified). Re-export them from `forage.ts` for API stability.

```
crop-quality.ts ──(FORAGE_STORAGE)──► forage-constants.ts   [leaf]
forage.ts       ──(harvestQualityOverlay)──► crop-quality.ts
forage.ts       ──(re-export)──► forage-constants.ts
                 (no edge crop-quality → forage; SCC broken)
```

**Option B — context injection.** If `harvestQualityOverlay` itself needs forage behaviour, pass it through an existing context rather than importing back. The pattern is already live: `src/farmbench/engine/livestock-tick.ts:148-176` declares `LivestockHerdTickContext` with a `readonly updateLivestock: (…)` field, used at `:1248`; `lat.md/design-decisions.md:79` names this as the sanctioned fix. Add the narrowly needed function to the relevant `TickSystemContext` (`tick.ts:49-53`) instead of a reverse import.

## Preserved properties

Neither option changes physics, system order, tool names or exported names: Option A keeps the symbols reachable through the existing `forage.ts` barrel; Option B keeps them on the context object. Repeat `bun run cycles` after each individual edge is removed so the SCC shrinks measurably; the 71-module failure is not expected to clear from this single pair alone.

## Blocker

Analysis-only: the proposed file move cannot be applied here, so the "after" graph is a design target, not an observed result. No runtime probe of the repaired graph was performed.
