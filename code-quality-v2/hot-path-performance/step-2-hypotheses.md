# Step 2 — Hypotheses (why the values and ordering stay fixed)

Each hypothesis names the exact work to remove, the invariant that keeps results identical, and the
precondition that must be proven before implementation. These are proposals only; no code changed.

## H-01 — Incremental canonical hashing (`facade.ts#stateHash`)

- **Observation:** `canonicalHashCached` is a pass-through (`canonical.ts:53-55`), so every
  `snapshot()` (`facade.ts:349-357`) via `dispatcher.ts#snapshotCached:560-577` reserializes the
  whole state and re-hashes it.
- **Hypothesis:** reuse `canonicalStringifyCached`'s WeakMap (`canonical.ts:16,25-27`) behind a new
  `canonicalHashIncremental`, so unchanged subtrees are encoded once. The byte stream is produced
  by the *same* `encode` function (`:63-163`): only repeated visits are skipped. Key sorting
  (`:114,126,146`), `TYPE_TAG` handling (`:106-127`), number/`-0` rules (`:76-86`), and the
  version prefix (`:41`) are untouched, so SHA-256 input is identical.
- **Risk / precondition:** the WeakMap is keyed by object identity, and `createSession` mutates
  `run.state` in place (`dispatcher.ts:362-373`). A cached subtree would go stale. This hypothesis
  is therefore **blocked until OB-01 is fixed** or a content-revision key is introduced.
- **Proof required:** for the opening state and every ticked state at seed 1,
  `canonicalHashIncremental(s) === canonicalHash(s)`; golden hashes unchanged; a regression test
  covering the mutation path.

## H-02 — Observation cache coverage + one-fold NAV

- **Observation:** `cachedObservation` (`observe.ts:55-111`) exists but the `get_observation` tool
  calls `buildObservation` directly (`tools/registry/observe.ts:264-268`); the published NAV uses
  `terminalNavCents` (`observe.ts:1273-1275`) which yields two `navCore` folds via
  `scoreFarmRun:809-821`.
- **Hypothesis:** route the tool through `cachedObservation` with its existing options spread; the
  cache key already includes `navCents`, `seed`, `rounds`, `includeYesterday`, and full transcript
  content (`observe.ts:60-83`), so no caller can receive a view built for different options.
  Separately compute `finance.navCents` from a single `computeNav`/`forcedLiquidationBreakdown`
  fold when `options.navCents === undefined`, choosing basis by the same `isBankrupt` predicate
  (`:1273-1275`, `facade.ts:339-343`).
- **Why values are unchanged:** `scoreFarmRun` with `openingState === terminalState` already
  shares folds (`scoring.ts:809-821`), and `terminalNavCents(s,'completed')` resolves to the
  holding total while `'bankrupt'` resolves to forced — the same totals the one-fold path reads.
  `rumours` remains appended after the cached observation (`tools/registry/observe.ts:275-279`).
- **Proof required:** observation object digest equality for repeated calls at the same state and
  for both bases (including a bankrupt fixture), and unchanged state hash before/after reads.

## H-03 — Bench gates fail closed

- **Observation:** `tick-bench.ts:216-223` and `check-budgets.ts:58-75` swallow a missing baseline,
  and no `realism/` directory exists.
- **Hypothesis:** making the baseline mandatory changes only validation behavior, never simulation
  output. This is the precondition for treating any before/after comparison as evidence.
- **Proof required:** with a frozen seed-1 fixture present, the gate must fail when p95 exceeds
  baseline × 1.1 and pass when it does not; no engine code is touched.

## H-04 — RNG scratch buffer, nested prefix map, single validation

- **Observation:** per-draw key string and buffers (`rng.ts:149,188-210`) and duplicate coordinate
  checks in distribution helpers (`:271,289,313,369,411,446` vs `:186`).
- **Hypothesis:** a nested `Map<seed, Map<stream, prefix>>` with the same global 1,024 FIFO cap, and
  a reusable scratch buffer hashed as `scratch.subarray(0, offset)`, produce the identical byte
  sequence into blake2b. `framePart` framing (`:133-145`) and the high-53-bit conversion (`:211`)
  are unchanged. Removing the inner validation changes only how many times the same coordinates
  are checked, not the draw address values.
- **Risk / precondition:** scratch growth must be capped (e.g. 64 KiB with allocation fallback) so a
  long `phase` cannot grow memory without bound; stream namespace literals must stay byte-identical.
- **Proof required:** fixed-coordinate digest equality across 50,000 seed-1 draws; RNG isolation
  and stream-independence tests green.

## H-05 — Rollup key/allocation compaction and registry pruning

- **Observation:** `zoneKeyFor` builds a string even on hits (`rollup-cache.ts:117-125,140-147`);
  `cachedFieldRollup` does two `zones.map` passes (`:173-178`); `liveCaches` never shrinks
  (`:47-49,65-77`).
- **Hypothesis:** nested identity-keyed entries keep the same `(scope, fieldId, zoneId, layer,
  version)` equivalence class while avoiding string construction on hits. A single loop over
  `zones` produces the same ordered `means` and `acres` arrays, so `fieldRollup`'s arithmetic and
  order are unchanged. Pruning dead `WeakRef`s only changes registry length, not cache behavior.
- **Risk / precondition:** `markRollupDirty` (`:89-95`) must still clear all entries so a dirty
  version recomputes exactly once (`tests/unit/parallel-rollup-cache.test.ts:60-82`).
- **Proof required:** cached value equality against fresh `zoneMean`/`fieldRollup`, hit/miss/bump
  counters unchanged, parallel parity tests green.

## H-06 — `executeCommand` digest reuse

- **Observation:** three whole-state hashes per command (`commands.ts:77,87,110`); no `src/` caller.
- **Hypothesis:** once H-01 provides a proven incremental hasher, reuse it for the three sites; on
  `dryRun` the `state`, `applied`, and `next` references coincide (`:78,84-85`), so one digest can
  serve both log fields without changing their values.
- **Proof required:** `stateHashBefore`, log-id suffix, and `stateHashAfter` byte equality.
  Blocked by OB-01 for the same reason as H-01.

## H-07 / H-08 / H-09 — orchestration cleanups

- `SYSTEM_INDEX` (`tick.ts:61-63`) already enforces strictly increasing canonical indices, so the
  `seen` Set (`:132,138,146`) is redundant; removing it cannot change which sets are accepted.
  `assertSameSystemSet` can use `Set` membership with identical missing/extra names and error text.
- Storing `expectedNames` beside cached systems in `facade.ts#SYSTEM_SET_CACHE` (`:39,277-304`)
  skips factory calls on a hit while keeping the same cache key and the same `assertSameSystemSet`.
- A transcript content revision can replace the full join in `observe.ts:60-83` only if it changes
  on every content change; otherwise the current key must be kept (correctness over speed).

## Invariants that no hypothesis may cross

- Canonical system order and exact system set (`tick.ts:26-43,87-90`), system/finance subsystem
  order (`lat.md/design-decisions#Comparability contracts`), and all draw addresses/streams.
- Key/field ordering by UTF-16 code units (`canonical.ts:165-181`), never `localeCompare`.
- `CANONICAL_VERSION`, the `farmbench-canonical-json-v1\0` prefix (`:41`), and golden fixtures.
- Bounded caches and LOD caps (`rng.ts:130`, `facade.ts:42`, `observe.ts:57`, `lod.ts:34`).
