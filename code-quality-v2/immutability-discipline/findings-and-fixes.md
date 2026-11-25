# Findings and fixes — immutability discipline

Severity-ranked, source-verified findings from a read-only audit against
`code-quality-prompts/13-immutability-discipline.md` and the immutable-state
contract in `lat.md/design-decisions.md#Immutable state`,
`lat.md/state-model.md`, `lat.md/state-seams.md`, `lat.md/invariants.md`, and
`lat.md/simulation.md#Farm state and invariants`.

**No repository file was changed.** Every "Fix" below is a PROPOSED text-only
change for a later, separate implementation request. Every finding cites exact
current `file:line`. Command-based validation was intentionally skipped per
operator instruction (see [step 6](step-6-validation.md)). The prior audit at
`code-quality/immutability-discipline/` was consulted only as a light
cross-check; all conclusions here were re-verified against current source.

## Summary table — in-scope findings

| ID | Severity | Finding | Key evidence |
|---|---|---|---|
| M-01 | **Medium** | Immutability is convention-only while 6+ identity caches and rollback-by-reference depend on it; no runtime freeze or tool-path mutation detection. | `engine/facade.ts:39,318-328`; `runner/dispatcher.ts:282-288,560-577`; `tests/unit/engine/state-immutability.test.ts:22-30` |
| L-01 | **Low** | `snapshot()` and `snapshotCached()` expose a shared mutable `clock` reference into committed state. | `engine/facade.ts:334`; `runner/dispatcher.ts:564` |
| L-02 | **Low** | `TickSystemContext.completedClock` shares the pre-tick state clock with every system (latent write-back path). | `engine/tick.ts:91-94` |
| L-03 | **Low** | Mutation-detection tests cover only `endPhase` and only two known canonical-omission branches; no general undefined-key / tool-path scan. | `tests/unit/engine/state-immutability.test.ts:22-30`; `tests/unit/engine/canonical-omission.test.ts:29-99` |
| I-01 | **Info (works)** | No in-place `FarmState` mutation across tick boundaries; all `delete`/`push`/index writes are on fresh copies. | `step-1`, `step-2` citations |
| I-02 | **Info (drift)** | Prior F-01/F-03/F-04 are fixed; `SNAPSHOT_CACHE` removed; `stateHash` now uncached. | `engine/livestock-tick.ts:1091-1103`; `engine/poultry.ts:457-463`; `core/canonical.ts:47-55` |

## Out-of-scope blockers / notes (not proposed for change)

- **Mutable session state is intentional and not `FarmState`:**
  `src/farmbench/runner/session-snapshot.ts:31,90,136-147` clones and rolls back
  `gridWorld.store`, `rollupCache.entries`, and `transcript.length` in place;
  `src/farmbench/engine/spatial/grid-tick.ts:723-724` writes
  `entry.zoneIndexCacheKey`/`zoneIndexCache` on a `GridFieldEntry`. These are
  session caches, not farm state, and are explicitly "mutable session seams"
  (`session-snapshot.ts:1,10`). Do not freeze them as part of this focus.
  FarmState immutability is what makes `session.run = snapshot.run`
  (`session-snapshot.ts:106`) a valid rollback.
- **Validation skipped by instruction:** no commands were run; environment
  blockers reported by the earlier audit are not reproduced here. See step 6.
- **`prompts/`, `testing_prompts/`, `environmental-prompts/`, `sales-prompts/`,
  and `agent-*` outputs are out of scope** per prompt section 5; none were read
  or touched.

---

## M-01 — Medium — immutability enforced only by convention

### Evidence

- Identity caches that would go stale after any future in-place write:
  `src/farmbench/engine/facade.ts:39` (`NAV_CACHE` WeakMap) and `:318-328`
  (`navSnapshot`); `src/farmbench/runner/dispatcher.ts:282-288` (`snapshotCache`),
  `:290-294` (`toolNameCache`), `:560-577` (`snapshotCached`),
  `:1531-1546` (`availableTools`); `src/farmbench/engine/observe.ts:56,92-110`
  (`OBSERVATION_CACHE`); `src/farmbench/providers/prompt.ts:335,419-429`
  (`OBSERVATION_BODY_CACHE`); `src/farmbench/core/canonical.ts:15-27` with
  `src/farmbench/runner/reflection.ts:45-63` (`CANONICAL_STRING_CACHE` via
  `canonicalStringifyCached`).
- Rollback depends on reference stability:
  `src/farmbench/runner/session-snapshot.ts:67-99` captures `run` by reference,
  `:106` restores it.
- No runtime freeze of `FarmState`: the only `Object.freeze` calls are static
  config at `src/farmbench/engine/application-constraints.ts:592`,
  `src/farmbench/engine/market-sale-paths.ts:210`,
  `src/farmbench/engine/credit.ts:340`,
  `src/farmbench/engine/timing-curves.ts:713`,
  `src/farmbench/tools/registry.ts:457`.
- The only deep-freeze test covers `endPhase`:
  `tests/unit/engine/state-immutability.test.ts:22-30`; tool handlers are not
  frozen.

### Effect

No current defect — this audit found zero in-place state writes. But a single
future write to a cached state object would make NAV, observations, prompt
bodies, tool-name lists, and reflection revisions silently stale with no error,
which is exactly the corruption the spec guards against.

### Fix — PROPOSED (text only)

1. Add a gated structural-freeze helper in a dependency-free leaf module,
   e.g. `deepFreezeState(state: FarmState): FarmState` (recursively `Object.freeze`
   plain objects/arrays; skip the catalog bundle and non-state session caches).
   Per `lat.md/design-decisions.md#Cycle-free module graph`, keep it leaf-side.
2. Invoke it only under a validation policy (e.g. `FARMBENCH_VALIDATE=always`
   or test builds) at the state-return boundaries:
   `src/farmbench/engine/facade.ts:172-178` (`createRun`),
   `:232-238` (`restoreRun`), `:307` (`endPhase` return), and
   `src/farmbench/engine/tick.ts:105` (`runTick` return).
3. Mirror `tests/unit/engine/state-immutability.test.ts:13-18`'s `deepFreeze`
   into a dispatcher-path test that freezes `session.run.state` before
   `invokeToolCore` (see L-03).
4. Before rollout, gate on golden/reference/invariant suites staying
   byte-identical; a structural freeze must not alter `structuredClone`
   (`facade.ts:221`) or canonical serialization (`core/canonical.ts:63-163`).
   If O(state) freezing is too costly in production, keep it test-only and
   document that identity caching relies on convention.

## L-01 — Low — snapshot APIs return a shared clock reference

### Evidence / before

`src/farmbench/engine/facade.ts:331-339`:

```ts
export function snapshot(run: FarmRun): RunSnapshot {
  const nav = navSnapshot(run);
  return {
    clock: run.state.clock,          // :334 — shared reference
    stateHash: stateHash(run.state),
    ...
  };
}
```

`src/farmbench/runner/dispatcher.ts:560-577` `snapshotCached()` likewise returns
`clock: session.run.state.clock` at `:564` on both the cached and fresh arms.

`RunSnapshot.clock` is typed `FarmState['clock']`
(`src/farmbench/engine/facade.ts:82`), so callers can write to it. A mutation
would alter committed state without changing its identity, leaving
`NAV_CACHE`, `snapshotCache`, `OBSERVATION_CACHE`, and `OBSERVATION_BODY_CACHE`
stale. Current callers appear read-only (no `clock.<field> =` writes found in
`src/`), so this is a latent exposure, not an active bug.

### Fix — PROPOSED (text only)

After (in `facade.ts:334` and `dispatcher.ts:564`):

```ts
clock: { ...run.state.clock },          // facade
clock: { ...session.run.state.clock },  // dispatcher, both arms
```

Preserve field order by spreading (the clone keeps the same key insertion
order). Confirm `SimClock` has no nested mutable objects:
`src/farmbench/engine/clock.ts` builds it from flat fields
(`:100-130` returns `{ ...clock, phase/day/ticks, … }`); if a nested field is
ever added, use `structuredClone` instead. No hash impact: `snapshot().clock`
does not feed `stateHash`.

## L-02 — Low — tick systems receive the pre-tick clock by reference

### Evidence / before

`src/farmbench/engine/tick.ts:91-94`:

```ts
const systemContext: TickSystemContext = {
  ...context,
  completedClock: state.clock,        // :93 — previous state's clock object
};
```

This context is passed to every `system.run(current, systemContext)` at
`:99-101`. `TickSystemContext.completedClock` is declared `readonly` at
`:50`, but that is compile-time only. A system that writes
`context.completedClock.day = …` would mutate the previous (already snapshotted)
state. No such write exists today (grep for `completedClock.<field> =` and
`context.completedClock =` returned no assignments; all uses are reads such as
`src/farmbench/engine/scheduler/index.ts:1272`,
`src/farmbench/engine/livestock.ts:361`, `src/farmbench/engine/bees.ts:813`).

### Fix — PROPOSED (text only)

Either (a) hand systems a defensive copy:

```ts
completedClock: { ...state.clock },
```

at `tick.ts:93` (flat `SimClock`, so a shallow spread suffices), or (b) keep the
shared reference but freeze it as part of M-01's gated `deepFreezeState` so a
future write fails loudly. Option (a) is cheaper and removes the shared
reference outright; both preserve the values systems read. No change to
`CANONICAL_SYSTEM_ORDER`, system order, or state field order.

## L-03 — Low — mutation-detection coverage is narrow

### Evidence

- `tests/unit/engine/state-immutability.test.ts:22-30` deep-freezes
  (`deepFreeze` at `:13-18`) and runs `endPhase` three times; `:32-45` checks
  `restoreRun` isolation; `:47-55` checks structural sharing. It never invokes
  a tool handler through `src/farmbench/runner/dispatcher.ts#invokeToolCore`.
- `tests/unit/engine/canonical-omission.test.ts:29-52,55-99` covers exactly the
  two formerly broken branches (`newbornHead`, molt recovery) and asserts
  `Object.hasOwn(...) === false` plus `snapshot().stateHash ===
  canonicalHash(state)`. It does not scan an arbitrary tick's state for
  undefined-valued own keys.

### Fix — PROPOSED (text only)

1. Add a dispatcher test that deep-freezes `session.run.state`, calls a mutating
   tool via `invokeToolCore`, and asserts no throw — proving handlers rebuild
   rather than write in place. Add one `# @lat:` comment per spec section per
   `AGENTS.md` (e.g. `[[unit-engine#Engine unit tests#state immutability]]`).
2. Add a general helper to the immutability suite that walks a state produced
   by `endPhase` and asserts `Object.values(node).every(v => v !== undefined)`
   for every own-key object, plus `stateHash(state) === canonicalHash(state)`.
   Keep it seed-addressed (e.g. seed `1`) and provider-free.
3. Land with M-01; no golden update expected.

## I-01 — Info (works) — controls currently in place (do not regress)

- Zero direct `state.<path> =` writes in `src/` (only `typeof state.notices = []`
  type annotations at `src/farmbench/engine/bees.ts:786,1198`); zero
  `Object.assign(`; no `completedClock.<field> =` writes.
- `delete` only on fresh copies:
  `src/farmbench/engine/land-enterprises.ts:250-252,304`,
  `src/farmbench/engine/owner-exposure.ts:81-83`,
  `src/farmbench/engine/livestock-tick.ts:1100-1103`,
  `src/farmbench/engine/poultry.ts:457-463`.
- Array order preserved by `[...arr, item]` / `.map` / `.filter` / copy-then-
  `splice` (e.g. `src/farmbench/engine/waste-system.ts:281,296`,
  `src/farmbench/tools/registry/operations.ts:305-311`,
  `src/farmbench/tools/registry/markets.ts:1127-1132`).
- Tick rebind: `src/farmbench/engine/tick.ts:95-105`; facade commit:
  `src/farmbench/engine/facade.ts:300-307`; dispatcher commit:
  `src/farmbench/runner/dispatcher.ts:1459`.
- Canonical keys sorted by code units at
  `src/farmbench/core/canonical.ts:146,165-179`; `undefined` rejected at `:88-92`.

No fix. Recorded so M-01/L-01/L-02/L-03 do not weaken these guarantees.

## I-02 — Info (drift since the earlier audit) — verified current state

- Prior F-01 is fixed: `src/farmbench/engine/livestock-tick.ts:1091-1103` and
  `src/farmbench/engine/poultry.ts:457-463` delete keys on copies instead of
  writing `undefined`.
- Prior F-03 is fixed: `tests/unit/engine/canonical-omission.test.ts:29-99`
  covers both branches through `snapshot()`.
- Prior F-04 is gone: `src/farmbench/engine/scheduler/zone-commit.ts:105-122`
  now builds a fresh `fields` array; no dead `stamp` local.
- Cache surface changed: `src/farmbench/engine/facade.ts` has `NAV_CACHE`
  (`:39`) but no `SNAPSHOT_CACHE`; `stateHash` at `:343-345` calls
  `canonicalHashCached`, which is now uncached
  (`src/farmbench/core/canonical.ts:47-55`). `CANONICAL_STRING_CACHE` is used
  only by `src/farmbench/runner/reflection.ts:52`.

No fix. This is context for why a future in-place write would be caught by
hashing but would still leave the remaining identity caches stale (M-01).
