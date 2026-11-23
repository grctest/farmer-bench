# Step 5 — Verify cache safety

Confirm `snapshot` and `navSnapshot` still cache by state identity and return
consistent values for the same state object, and enumerate every other cache whose
correctness depends on state immutability. This document reports the audit; it
proposes no code edits.

## 5.1 The two facade caches

- `SNAPSHOT_CACHE = new WeakMap<FarmState, RunSnapshot>()` (`engine/facade.ts:34`)
- `NAV_CACHE = new WeakMap<FarmState, RunNavSnapshot>()` (`engine/facade.ts:36`)

`navSnapshot` (`:299-310`) reads `NAV_CACHE.get(run.state)`, computes
`navBasis = isBankrupt(state) ? 'forced' : 'holding'` and the matching NAV only on
a miss, then stores a frozen-by-convention snapshot. `snapshot` (`:312-324`) reads
`SNAPSHOT_CACHE.get(run.state)`, derives NAV via `navSnapshot(run)` (so both caches
see the same object) and stores `{ clock, stateHash, navCents, navBasis }`.
`stateHash` (`:328-330`) delegates to `canonicalHashCached(state)`.

**Consistency for the same object:** two calls with identical `run.state` identity
return the same `RunSnapshot` object and the same `RunNavSnapshot` object. The
dedicated test `tests/unit/engine/facade.test.ts:125-132` asserts
`expect(navSnapshot(run)).toBe(nav)` and parity with the full snapshot; it PASSes.

**Hazard model:** if any prior state object were mutated after being cached, the
WeakMap would still return the old value while the live state had changed —
silently corrupting replay, observation, and scoring. No such mutation exists
([step-1](step-1-find-mutations.md), [step-2](step-2-return-new-state.md)), so the
caches are safe today.

## 5.2 Every other state-identity cache

| Cache | Declaration | Key | Invalidation |
|---|---|---|---|
| `CANONICAL_STRING_CACHE` | `core/canonical.ts:16` | object identity (`WeakMap<object,string>`) | new subtree object ⇒ new cache entry; doc at `:20-29` says callers must treat cached objects as immutable. |
| `OBSERVATION_CACHE` | `engine/observe.ts:56` | `FarmState` identity | per-state `Map` of option variants, bounded to 16 (`:57,105`); `cachedObservation` at `:92-…`. |
| `OBSERVATION_BODY_CACHE` | `providers/prompt.ts:180` | `session.run.state` identity | per-state `Map<string,string>` (`:260-264`). |
| `session.snapshotCache` | `runner/dispatcher.ts:280,437,572` | stores `{ state, hash, navCents, navBasis }` | `snapshotCached` (`:561-580`) compares `cached.state === session.run.state`. |
| `session.toolNameCache` | `runner/dispatcher.ts:287,438,1458-1467` | stores `{ state, phase, names }` | `availableTools` compares state identity **and** phase. |
| Reflection revisions | `runner/reflection.ts:8-13,45-65` | `objectRevisions` WeakMap + bounded `contentRevisions` Map | comment at `:40-43`: "Engine state is immutable, so identity alone would be safe"; content cache preserves equal-content semantics. |
| Scripted dedupe | `runner/scripted.ts:84` | `WeakMap<object, unknown>` | local traversal guard. |

All of these rely on the same convention: state objects are never written after
creation. `persistence/statement-cache.ts:48` is keyed by `Database`, not state,
and is out of scope.

## 5.3 Contract verification

- `bun run golden` → 5 pass / 0 fail, including all 1,460 phase hashes
  (`tests/golden/noop-run.test.ts:39-65`): every phase's `snapshot(run).stateHash`
  matches pinned bytes, so cached and uncached hashes agree across the run.
- `tests/unit/zz-todo-v3-contracts.test.ts:1052-1065` asserts
  `canonicalStringifyCached(run.state) === canonicalStringify(run.state)` and
  `canonicalHashCached(run.state) === canonicalHash(run.state)`, and repeats the
  check for a spread-derived `next` state.
- `tests/unit/engine/observe-cache.test.ts:10-29` asserts that two
  `cachedObservation(run.state)` calls return the identical object, that a changed
  option returns a different object, and that the same option reuses it.
- `tests/unit/engine/state-immutability.test.ts:22-55` deep-freezes `run.state`
  and completes three `endPhase` ticks, proving no cache key is mutated in place.

All four suites PASS under Bun 1.3.14 ([step-6](step-6-validation.md)).

## 5.4 Proposed hardening (defense in depth)

No cache bug was found, but immutability is enforced by convention only — no
`Object.freeze` is applied to `FarmState` at runtime (the only freezes are static
config: `engine/application-constraints.ts:592`, `engine/market-sale-paths.ts:210`,
`tools/registry.ts:441`). A single future in-place write would silently poison all
caches above. Proposals (text only, **not applied**):

1. **F-02** — Add a gated structural freeze at the state boundary (e.g. in
   `facade.ts#createRun`, `#restoreRun` and `tick.ts#runTick` return paths, enabled
   under `FARMBENCH_VALIDATE=always` or test mode) so a future write throws loudly
   instead of returning stale cache values. Must be verified against the full
   golden suite and the existing deep-freeze test before enabling in production.
2. **F-03** — Add a regression test that drives the `newbornHead`/molt-recovery
   branches and calls `snapshot()` after each, so a reintroduced `undefined` key
   fails at the cache boundary rather than in an unrelated hash comparison.

## 5.5 Conclusion

`snapshot` and `navSnapshot` still cache by state identity and return consistent
values for the same object; the same holds for the other identity caches in §5.2.
No mutation invalidates them. Findings **F-02/F-03** are optional hardening, not
fixes for a present defect.
