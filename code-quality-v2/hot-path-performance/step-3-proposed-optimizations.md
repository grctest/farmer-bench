# Step 3 — Proposed optimizations (text only; none applied)

Concrete before/after sketches for a later implementation request. They are **not** patches: no
source file was edited. Apply only after the equivalence plan in
[step 4](step-4-equivalence-proof.md) is satisfied.

## P-01 — restore a proven incremental hash (blocked by OB-01)

File: `src/farmbench/core/canonical.ts`, `src/farmbench/engine/facade.ts`.

Before (`canonical.ts:47-55`):
```ts
export function canonicalHashCached(value: unknown): string {
  return canonicalHash(value);
}
```

After (proposed; symbol name kept for callers, semantics documented):
```ts
export function canonicalHashCached(value: unknown): string {
  return bytesToHex(
    sha256(
      UTF8.encode(
        `farmbench-canonical-json-v${CANONICAL_VERSION}\0${canonicalStringifyCached(value)}`,
      ),
    ),
  );
}
```
`facade.ts#stateHash:361-363` keeps calling this symbol. Preconditions, in order:
1. `createSession` (`dispatcher.ts:362-373`) must build a new `FarmState` instead of assigning into
   `run.state.extendedSystems`; alternative: key the cache on an explicit content revision.
2. `canonicalHashCached(s) === canonicalHash(s)` must pass for the opening state and all 1,460
   seed-1 ticked states before any caller relies on it.
3. Update `lat.md/provenance-integrity.md:11` and `lat.md/core-primitives.md:41` in the same change
   (HP-11), since the current text already claims the caching behavior this restores.

If precondition 1 cannot be met: keep the no-op wrapper, rename it to make the lack of caching
explicit, and do **not** claim a hashing speedup. Do not combine the two designs.

## P-02 — observation cache coverage and one-fold NAV

File: `src/farmbench/tools/registry/observe.ts`, `src/farmbench/engine/observe.ts`,
`src/farmbench/engine/facade.ts`.

Before (`tools/registry/observe.ts:264-273`):
```ts
invoke: (state, _args, context) => ({
  state,
  code: 'OK',
  data: {
    ...buildObservation(state, {
      ...(context?.includeYesterday === undefined ? {} : { includeYesterday: context.includeYesterday }),
      ...(context?.seed === undefined ? {} : { seed: context.seed }),
    }),
```

After (proposed):
```ts
invoke: (state, _args, context) => ({
  state,
  code: 'OK',
  data: {
    ...cachedObservation(state, {
      ...(context?.includeYesterday === undefined ? {} : { includeYesterday: context.includeYesterday }),
      ...(context?.seed === undefined ? {} : { seed: context.seed }),
    }),
```
The `rumours` field at `:275-279` stays outside the cached view.

Before (`observe.ts:1273-1275`):
```ts
navCents:
  options.navCents ??
  terminalNavCents(state, isBankrupt(state) ? 'bankrupt' : 'completed'),
```

After (proposed; keep `isBankrupt` as the sole basis authority):
```ts
navCents:
  options.navCents ??
  navSnapshotForState(state).navCents,
```
where `navSnapshotForState` is a new `WeakMap<FarmState, RunNavSnapshot>` in `facade.ts` using the
same basis selection as `navSnapshot:339-343`. Add a bankrupt fixture test before merging.

## P-03 — bench gates fail closed

File: `scripts/bench/tick-bench.ts`, `scripts/bench/check-budgets.ts`,
`scripts/bench/parallel-bench.ts`, `scripts/bench/year-proof.ts`.

- `tick-bench.ts:216-228`: replace `catch { baselineP95 = null }` with a thrown/exited error when
  the baseline fixture is missing; keep the `≤ baseline × 1.1` formula at `:224`.
- `check-budgets.ts:58-75`: same fail-closed behavior for `baselinePath`; keep the realism p95 ≤ 500
  check at `:47-55`.
- `parallel-bench.ts:401,405` and `year-proof.ts:236`: route the two hard-coded `realism/bench/*`
  writes through the existing `--json`/`--out-dir` option so read-only validation is possible.
- Commit a frozen seed-1 `baseline.perf.json` from a reviewed run; no fixture edit is proposed here.

## P-04 — RNG allocation and validation reduction

File: `src/farmbench/core/rng.ts`.

- Replace `prefixCache` (`:127-130`) with a nested `Map<string, Map<string, Uint8Array>>`; keep one
  global counter capped at `MAX_PREFIX_CACHE_ENTRIES = 1024` and FIFO eviction (`:165-169`).
- Build the seed/stream domain parts inside the map-miss path only, so `` `farmbench-rng-v2-blake2b-64\0${seed}\0${stream}` ``
  at `:149` is not constructed on every draw.
- Introduce a module scratch `Uint8Array` (grown on demand, capped at 64 KiB with per-draw fallback):
  ```ts
  input.set(prefix, 0);
  let offset = prefix.length;
  offset = framePart(dayBytes, scratch, scratchView, offset);
  // ... phase, index ...
  const digest = blake2b(scratch.subarray(0, offset), { dkLen: 8 });
  ```
  Keep `framePart` (`:133-145`) and `getBigUint64(0,false) >> 11n` (`:211`) unchanged.
- Add `drawUniformUnchecked` called by `bernoulli:273-277`, `choice:293-296`, `poisson:324`,
  `beta:375-392`, `sampleNormal:418-426`, and `sampleGamma:477-500` after their own
  `validateCoordinates`, leaving public `uniform:97-105` validation intact.

## P-05 — rollup cache compaction and integration

File: `src/farmbench/engine/spatial/parallel/rollup-cache.ts`.

- `liveRollupCaches():70-77`: filter dead refs **in place** so `liveCaches.length` tracks live
  worlds; keep `WeakRef` and scope semantics.
- Add `WeakMap<FieldGrid, Map<string, RollupCacheEntry>>` storage so `cachedZoneMean:140-155` avoids
  the `:124` string key on hits; retain `version`, `hits`, `misses`, `bumps`, `lastBumpReason`, and
  `markRollupDirty:89-95` clearing.
- Fold `cachedFieldRollup:173-179` into one loop:
  ```ts
  const means: number[] = [];
  const acres: number[] = [];
  for (const zone of zones) {
    means.push(cachedZoneMean(cache, field, layer, zone.zoneId, zone.strips));
    acres.push(zone.acres);
  }
  return fieldRollup(means, acres);
  ```
- Wire the memo into a production grid read, or remove it with its spec updated; today its only
  callers are `tests/unit/parallel-rollup-cache.test.ts:91,102`.

## P-06 — `executeCommand` digest reuse

File: `src/farmbench/engine/commands.ts`.
- `:3` import the proven incremental hasher from `core/canonical.ts`.
- `:77,87,110` call it; on `dryRun` (`:78,84-85`) reuse the `state` digest for all three log fields.
- Leave `hashEffects` at `:108` unchanged; add before/after log-field equality test.

## P-07 — tick set checks

File: `src/farmbench/engine/tick.ts`.
- `:132,138,146` delete the `seen` Set; keep `SYSTEM_INDEX`, `:134-137` unknown/clock checks, and
  `:141-145` monotonic-index check (which already rejects duplicates).
- `:117-121` replace `filter`/`includes` with `Set` membership while preserving missing/extra names
  and the exact error text at `:123-125`.

## P-08 — cached expected names

File: `src/farmbench/engine/facade.ts`.
- `:39` change `SYSTEM_SET_CACHE` value type to `{ systems: readonly TickSystem[]; expected: readonly TickSystemName[] }`.
- `:277-304` on a hit with `systems === undefined && expected === undefined`, reuse both stored
  values and skip `catalogSystemOptions`/`standardSystemNames`; keep cache key, 16-entry limit, and
  clear-on-overflow at `:297-300`.

## P-09 — transcript revision key

File: `src/farmbench/engine/observe.ts`.
- `:60-84` replace the full transcript join with a revision derived from a session-owned transcript
  array identity/content version; preserve the arbitrary-array correctness requirement documented
  at `:62-64`. If no such revision is available at this layer, keep the current key.

## Explicitly NOT proposed

- Removing `assertStateInvariants` from `runTick:102-104` or `endPhase:305-311`.
- Reordering `CANONICAL_SYSTEM_ORDER` (`tick.ts:26-43`) or night-finance subsystems.
- Changing RNG stream names, framing, draw indices, or the hash domain prefix.
- Updating golden fixtures or the reference-year baseline as a shortcut.
