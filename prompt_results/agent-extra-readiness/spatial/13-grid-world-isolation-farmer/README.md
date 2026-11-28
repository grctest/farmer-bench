# README — grid-world-isolation farmer

Scope: one narrow systems lens — **do run-scoped grid worlds keyed by seed and field keep concurrent sessions' rasters and rollup caches isolated?** Re-run against current `src/` and `lat.md/` on 2026-11-28 (Bun 1.4.5). Verdict: **PASS on isolation core; PARTIAL on observability and resume.**

`createGridWorld()` allocates a private `store` and uniquely scoped `rollupCache`; a `--seed 1` probe produced distinct scopes (`world-4` vs `world-5`), a version bump in one cache left the other untouched, and a world-B lookup of a world-A entry returned `undefined`. The suspected cross-world memo leak is absent. The remaining gaps are that the agent cannot see its checksum/cache version, the persisted-resume hook has no caller, and a world-less engine fallback shares the module-global cache.

## Evidence legend

- `[SOURCE]` — direct read of current `src/` or non-test `lat.md/`.
- `[RUNTIME]` — fixed-seed `--seed 1` probe (`/tmp/opencode/probe-b21/probeA.ts`, `probeB.ts`), named tests.
- `[ARTIFACT]` — checked-in test.

## Stage documents

1. [Orientation](01-orientation.md) — which world/cache a session owns.
2. [World creation](02-world-creation.md) — factory versus module-global store.
3. [Key isolation](03-key-isolation.md) — `${seed}::${fieldId}` keys.
4. [Raster independence](04-raster-independence.md) — byte-identical cross-world state.
5. [Cache independence](05-cache-independence.md) — scoped version bumps and keys.
6. [Dirty signalling](06-dirty-signalling.md) — `markRollupDirty` and `notifyZoneCommits`.
7. [Disposal](07-disposal.md) — drop one world, keep the other ticking.
8. [Evidence and settlement](08-evidence-and-settlement.md) — agent visibility gaps.

## Findings index

See [findings-and-fixes.md](findings-and-fixes.md): 2 Medium, 3 Low.

## Pass items for the lens

- `createGridWorld:255-259` owns its store and cache; `storeKey:281-283` keys by seed/field; `markRollupDirty:89-95` bumps only the passed cache. `[SOURCE][RUNTIME]`
- `bun test tests/unit/parallel-rollup-cache.test.ts` → 6 pass / 0 fail (25 expects). `[RUNTIME][ARTIFACT]`

## Probe command

```
/workspace/.bun/bin/bun /tmp/opencode/probe-b21/probeA.ts
```

No source, test, config, doc, prompt, golden artifact, or folder outside this output folder was modified.
