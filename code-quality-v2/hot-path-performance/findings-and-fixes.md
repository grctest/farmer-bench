# Findings and fixes — hot-path profiler (v2)

Severity-ranked, source-verified findings from a read-only audit against current code.
**No repository file was changed.** Every fix below is a PROPOSED text-only change for a later,
explicit implementation request. Command-based validation was intentionally skipped per operator
instruction; see [step 6](step-6-validation.md). The earlier audit at
`code-quality/hot-path-performance/` was used only as a light cross-check: its F-01 premise is no
longer true and its measurement numbers are not reproduced here.

## In-scope findings

| ID | Severity | Finding | File / symbol | Evidence |
|---|---|---|---|---|
| HP-01 | **High** | Canonical hashing reserializes the whole state on every snapshot; the "cached" hasher is a no-op | `core/canonical.ts#canonicalHashCached:53-55`, `#canonicalHash:37-45`; `engine/facade.ts#stateHash:361-363` | [detail](#hp-01--high--canonical-hash-cache-is-defanged-and-the-hot-path-pays-full-reserialization) |
| HP-02 | **High** | Observation cache wired only to provider prompts; `get_observation` rebuilds uncached and pays two NAV folds | `engine/observe.ts#cachedObservation:55-111,#buildObservation:1179,1273-1275`; `tools/registry/observe.ts:264-268` | [detail](#hp-02--high--observation-cache-only-half-wired-and-nav-is-over-computed) |
| HP-03 | **High** | Performance regression gates fail open with no frozen baseline; bench scripts write into the repo | `scripts/bench/tick-bench.ts:213-239`; `scripts/bench/check-budgets.ts:41,73-75` | [detail](#hp-03--high--performance-gates-fail-open-so-no-optimization-can-be-certified) |
| HP-04 | **Medium** | RNG draws allocate ~7 short-lived objects and validate coordinates twice | `core/rng.ts#prefixBytes:148-151`, `#drawUniform:179-213`, `#bernoulli:271`, `#choice:289`, `#poisson:313`, `#beta:369` | [detail](#hp-04--medium--rng-draws-allocate-per-draw-buffers-and-key-strings) |
| HP-05 | **Medium** | Rollup field memo unused in production; key/allocation churn; live-cache registry never pruned | `engine/spatial/parallel/rollup-cache.ts:47-77,117-125,163-180` | [detail](#hp-05--medium--rollup-cache-partially-integrated-with-unbounded-registry) |
| HP-06 | **Medium** | `executeCommand` still hashes whole state three times (prior fix not applied; no production callers) | `engine/commands.ts#executeCommand:77,87,110` | [detail](#hp-06--medium--executecommand-still-hashes-the-state-three-times) |
| HP-07 | **Low** | Tick system-set validation is O(n²) and allocates a `Set` every tick | `engine/tick.ts#assertSameSystemSet:113-127`, `#validateSystemOrder:130-149` | [detail](#hp-07--low--tick-system-set-checks-are-on2-with-a-per-tick-set) |
| HP-08 | **Low** | `endPhase` rebuilds system options on every cache hit | `engine/facade.ts#endPhase:277-304` | [detail](#hp-08--low--endphase-rebuilds-default-options-on-cache-hits) |
| HP-09 | **Low** | Observation cache key serializes the whole transcript on every read | `engine/observe.ts#observationCacheKey:60-84` | [detail](#hp-09--low--observation-cache-key-serializes-the-full-transcript) |
| HP-10 | Info | Existing bounded caches, LOD ladder, hoisted hash views, and shared NAV fold are real and wired | `facade.ts:39-42,318-347`; `lod.ts:34,83-117`; `grid.ts:291-331`; `kernels.ts:78-92`; `scoring.ts:809-821` | [detail](#hp-10--info--verified-working-bounds-and-wired-caches) |
| HP-11 | Info | Docs overclaim the cached hasher; the implementation snapshot doc says hot-path work was not applied | `lat.md/provenance-integrity.md:11`, `lat.md/core-primitives.md:41`, `lat.md/code-quality-improvements.md:40` | [detail](#hp-11--info--documentation-drift-on-hash-caching) |

## Out-of-scope blockers (not proposed for change here)

- **OB-01 — in-place state mutation blocks safe hash memoization.** `createSession`
  (`src/farmbench/runner/dispatcher.ts:362-373`) assigns `run.state.extendedSystems` and
  `.marketRhythm` in place. This is why `canonicalHashCached` was deliberately made uncached
  (`lat.md/remediation-state.md:13-15`; sibling `code-quality-v2/immutability-discipline/`). Any
  proposal to restore identity-keyed state hashing (HP-01, HP-06) **must first** make this path build a
  new `FarmState`, or key the hash by an explicit content revision. Owned by the immutability focus.
- **OB-02 — no frozen performance baseline.** There is no `realism/` directory, so
  `realism/baseline/2026-11-11/baseline.perf.json` and `realism/bench/bench.json` are absent. This
  blocks a real before/after certificate (HP-03). Owned by bench tooling.
- **OB-03 — live model providers are not authorized.** Only deterministic drivers are in scope;
  the prompt's provider paths are out of scope for evidence collection here.
- **OB-04 — golden fixtures and the reference-year baseline are frozen** by prompt section 5.
  No fixture update is proposed as an optimization shortcut.
- **OB-05 — command-based validation was skipped by operator instruction.** All evidence below is
  source-derived; projections are hypothetical and must be re-measured before implementation.

---

## HP-01 — High — canonical hash cache is defanged and the hot path pays full reserialization

**Evidence.**
- `src/farmbench/core/canonical.ts:37-45`: `canonicalHash` builds
  `farmbench-canonical-json-v1\0${canonicalStringify(value)}` and SHA-256s it; `:41` calls the
  **uncached** `canonicalStringify`.
- `src/farmbench/core/canonical.ts:53-55`: `canonicalHashCached(value)` is exactly
  `return canonicalHash(value);`. Its doc comment at `:47-52` says "no identity cache, so in-place
  mutations are visible".
- The incremental cache `CANONICAL_STRING_CACHE` (`canonical.ts:16`) and
  `canonicalStringifyCached` (`:25-27`, which passes the cache into `encode` at `:66,98-99,158`)
  are reachable only from `src/farmbench/runner/reflection.ts:52`; a repo-wide search finds no hash
  caller using them.
- Hot path: `src/farmbench/engine/facade.ts:349-357` `snapshot()` → `:361-363` `stateHash()` →
  `canonicalHashCached` → full reserialization. `src/farmbench/runner/dispatcher.ts:560-577`
  `snapshotCached()` calls `snapshot()` whenever `session.run.state` changes, and `envelope()` at
  `:584-603` calls `snapshotCached` for every tool reply. So every state-changing tool round pays a
  full canonical walk of the farm state.
- `encode` (`canonical.ts:63-163`) sorts keys at `:114,126,146`, checks descriptors at `:147-155`,
  and allocates joined strings at `:105,115-120,127,156` on every visit. This is O(number of
  canonical nodes) per snapshot.

**Effect.** The most frequently executed hashing surface cannot reuse prior work. The prior audit's
claim of a 2.99×/5.29× cached hasher is stale against this source: the wrapper no longer caches.
Values are correct (no stale digest), but CPU and GC scale with full state size on every dispatch.

**Proposed fix (text only).**
1. Do **not** simply switch callers to the existing `canonicalStringifyCached`-based hasher while
   `createSession` mutates state in place (OB-01); that reintroduces stale hashes.
2. First remove the in-place write at `dispatcher.ts:362-373` so `FarmState` is immutable at every
   hash boundary (separate task; see immutability focus).
3. Then add `canonicalHashIncremental(value)` in `canonical.ts` that hashes
   `UTF8.encode('farmbench-canonical-json-v1\0' + canonicalStringifyCached(value))` with `sha256`,
   keeping `CANONICAL_VERSION`, the domain prefix, `TYPE_TAG`, and all sort/order code unchanged.
   Change `facade.ts#stateHash:362` to call it only after a regression test proves
   `canonicalHashIncremental(s) === canonicalHash(s)` for the opening state and every ticked state
   at seed 1 (see [step 4](step-4-equivalence-proof.md)).
4. Alternatively, if immutability cannot be established, keep `stateHash` uncached and delete or
   rename the misleading `canonicalHashCached` symbol and its doc claim; then pursue a
   revision-keyed cache rather than an identity-keyed one.
5. Add a test asserting equality after every documented mutation path, not just opening state.

**Before → after (projection, not measured).** One full `encode` traversal per changed-state
snapshot → one traversal of only changed subtrees when the WeakMap is warm; projected 3–10× fewer
`encode` calls per snapshot on a ticked seed-1 state. Digest must be **bit-identical**.

---

## HP-02 — High — observation cache only half-wired and NAV is over-computed

**Evidence.**
- `src/farmbench/engine/observe.ts:55-57` defines `OBSERVATION_CACHE` (WeakMap keyed by state,
  inner `Map` capped at 16 with FIFO eviction at `:105-108`); `cachedObservation` at `:92-111`
  builds the key at `:101` and calls `buildObservation` at `:104` on miss.
- Only production caller: `src/farmbench/providers/prompt.ts:371-383` (`cachedObservation(...)`).
  A repo-wide search shows the `get_observation` tool handler at
  `src/farmbench/tools/registry/observe.ts:264-268` calls `buildObservation` directly, as do
  `runner/play.ts:67`, `runner/delegation.ts:126`, and `validity/performance.ts:169`.
- `buildObservation` (`observe.ts:1179-1185`) rebuilds context and tail with no identity cache.
- `observe.ts:1273-1275` computes
  `options.navCents ?? terminalNavCents(state, isBankrupt(state) ? 'bankrupt' : 'completed')`.
  `src/farmbench/engine/state/nav.ts:65-70` routes that through `assessNavAcrossStates(state,state)`
  → `scoreFarmRun(state,state,outcome)` (`scoring.ts:796-836`).
- `scoreFarmRun` at `:809-821` already shares same-state folds, but still computes **two**
  `navCore` folds (`openingHolding` at `:810`, `openingForced` at `:811`) plus the
  `openingBases`/`terminalBases`/`stewardshipSignals` result object at `:826-835`, to publish a
  single `finance.navCents`. `navCore` (`:608-615`) is O(asset buckets and collections).
- `facade.ts#navSnapshot:336-347` already provides an identity-cached **one-fold** NAV with the
  same basis rule (`isBankrupt ? 'forced' : 'holding'`, `:339-343`), but it is keyed by `FarmRun`,
  not by `FarmState`, so `observe.ts` cannot reuse it.
- `cacheKey` at `observe.ts:60-83` includes `navCents` explicitly (`:78`), so an options-aware
  reuse preserving the `options.navCents` override is safe with respect to cache identity.

**Effect.** Multi-round agent phases (`lat.md/testing.md#Determinism and parallelism` allows 12+
rounds) can rebuild the whole observation on every `get_observation` dispatch and pay two NAV folds
for one number. The observation budget is 25 ms (`validity/performance.ts:35`).

**Proposed fix (text only).**
1. In `tools/registry/observe.ts:264-268`, call `cachedObservation(state, options)` instead of
   `buildObservation(state, options)`, preserving the spread of `includeYesterday` and `seed` and
   the extra `rumours` field added at `:275-279`. Do **not** cache the rumours wrapper unless its
   seed inputs are folded into the options key.
2. Expose `navSnapshotForState(state)` from `facade.ts` (WeakMap keyed by `FarmState`, same
   basis rule as `navSnapshot:339-343`) and use it in `observe.ts:1273-1275` only when
   `options.navCents === undefined`; keep the explicit override exactly as today.
3. Prove `terminalNavCents(s,'completed') === computeNav(s).total` and
   `terminalNavCents(s,'bankrupt') === forcedLiquidationNav(s)` for a seed-1 bankrupt fixture and
   all ticked states before swapping the folds.
4. Do not reuse an observation across different `options`; the existing key at `observe.ts:60-83`
   is the contract.

**Before → after (projection, not measured).** One full observation build per `get_observation`
call → one build per `(state, options)` pair; 2 NAV folds → 1 fold per published `navCents`.
No value or ordering change if the basis rule and override are preserved.

---

## HP-03 — High — performance gates fail open so no optimization can be certified

**Evidence.**
- `scripts/bench/tick-bench.ts:213-239`: the baseline read is wrapped in `try/catch` at `:216-223`,
  setting `baselineP95 = null` on failure; the standard regression check at `:224-228` runs only
  when `baselineP95 !== null`. The synthetic ≤500 ms band at `:229-233` still runs, so the script
  can print `TICK BENCH GATE PASS` (`:238`) without checking standard ticks.
- `scripts/bench/check-budgets.ts:10-29` defaults to `realism/bench/bench.json` and
  `realism/baseline/2026-11-11/baseline.perf.json`; `:41` reads the bench JSON unconditionally
  (a missing file throws), while `:58-75` swallows a missing baseline.
- This checkout has **no `realism/` directory** (directory listing verified), so both baseline
  fixtures are absent.
- `scripts/bench/parallel-bench.ts:399-408` writes `jsonPath` plus two fixed paths under
  `realism/bench/`; `scripts/bench/year-proof.ts:236` also writes unconditionally. These cannot be
  used in a read-only audit.
- The actual budget definitions exist and are not exercised by these gates:
  `validity/performance.ts#PERFORMANCE_BUDGETS:33-48` (tick 50 ms, observation 25 ms,
  dispatch_round 100 ms, scoring 50 ms) and `#PERFORMANCE_BASELINE`.

**Effect.** A future optimization could regress standard tick time and still receive a green bench
gate, defeating `lat.md/validity#Calibration and performance`. The prompt's step 4 (hash/golden
equivalence) and step 6 (budget validation) cannot be certified against a frozen baseline.

**Proposed fix (text only).**
1. Commit a reviewed frozen seed-1 `baseline.perf.json` at the path expected by both scripts.
2. Change `tick-bench.ts:216-228` and `check-budgets.ts:58-75` so a missing baseline is a hard
   failure (`process.exit(1)`) rather than a skipped check.
3. Add `--out-dir`/`--json` overrides for the hard-coded writes at `parallel-bench.ts:401,405` and
   `year-proof.ts:236` so read-only validation runs are possible.
4. Wire `check-budgets.ts` into `package.json#scripts.check` only after fixtures exist.
5. No simulation, hash, or value change; this is a validation-integrity fix.

---

## HP-04 — Medium — RNG draws allocate per-draw buffers and key strings

**Evidence.**
- `src/farmbench/core/rng.ts:97-105` `uniform` → `:179-213` `drawUniform`; `:186` and `:271/289/313/369/411/446`
  show coordinate validation is performed by both helpers and by the draw.
- `prefixBytes` at `:148-171` builds the template key `` `farmbench-rng-v2-blake2b-64\0${seed}\0${stream}` ``
  at `:149` on **every** call, even on a cache hit at `:150-153`.
- `drawUniform` allocates `dayBytes`, `phaseBytes`, `indexBytes` (`:188-190`), a new `Uint8Array`
  input (`:191-197`), a `DataView` (`:199`), the blake2b digest (`:205`), and another `DataView`
  (`:206-210`) — roughly seven short-lived objects per draw. `prefixCache` is bounded at 1,024 FIFO
  entries (`:127-130,165-169`), so this is allocation churn, not unbounded growth.
- 79 stream names at `:7-87`; these helpers are reached from weather, markets, pests, grid,
  herd, and dozens of other paths, so the per-draw cost compounds on 1,460-tick runs.

**Effect.** The most-called primitive generates avoidable GC pressure. blake2b likely dominates,
so the win is modest; the determinism risk is the real constraint.

**Proposed fix (text only).**
1. Replace `prefixCache` with a nested `Map<seed, Map<stream, Uint8Array>>` that preserves a single
   global 1,024-entry FIFO cap (count entries, not seeds), so the `:149` key string is not built on
   every draw.
2. Replace the per-draw `Uint8Array`/`DataView` with module-scoped scratch storage grown on demand
   and hashed strictly as `scratch.subarray(0, offset)`. **Cap scratch growth** (e.g. 64 KiB) and
   fall back to a per-draw allocation above the cap so a long `phase` cannot grow it without bound.
3. Keep `framePart` big-endian framing (`:133-145`), the digest conversion
   `getBigUint64(0,false) >> 11n` (`:211`), and every `${stream}/bernoulli|choice|poisson|normal`
   namespace literal unchanged.
4. Add an internal unchecked draw helper used after the public helper's own `validateCoordinates`
   to remove the duplicate validation at `:271/289/313/369/411/446`, keeping public `uniform`
   validation intact.

**Before → after (projection, not measured).** ~7 allocations/draw → ~0–1 on a warm prefix;
2 validation passes → 1. Must be proven with a fixed-coordinate digest comparison and
`tests/unit/rng-isolation.test.ts`.

---

## HP-05 — Medium — rollup cache partially integrated with unbounded registry

**Evidence.**
- `src/farmbench/engine/spatial/parallel/rollup-cache.ts:47-49`: `liveCaches` is an array of
  `WeakRef`; `:54-67` pushes one ref on every `createRollupCache`, and `:70-77` `liveRollupCaches()`
  filters dead refs but **never removes them**, so the array grows once per world/session for the
  life of the process. WeakRefs do not keep caches alive, but the array entries do accumulate.
- `:117-125` `zoneKeyFor` builds a `` `${scope}|${fieldId}|${zoneId}|${layer}|v${version}` `` string
  on every access (`:140-146`), including hits.
- `:163-180` `cachedFieldRollup` performs two separate `zones.map` passes (`:173-175`, `:178`).
- `cachedFieldRollup` has **no production caller**: a repo-wide search finds only
  `tests/unit/parallel-rollup-cache.test.ts:91,102`. The only production consumer of the memo is
  `cachedZoneMean` at `tools/registry/grid.ts:60-66`; `gridMoistureMean`
  (`grid-tick.ts:1029-1037`) still scans the whole raster per call and is used by the grid tool at
  `tools/registry/grid.ts:72`.
- Dirty invalidation is real: `markRollupDirty` (`:89-95`) bumps the version, clears entries, and
  `grid-tick.ts:667-670` calls it every grid tick; `scheduler/index.ts:637` calls `notifyZoneCommits`.
- Telemetry now reports the session cache correctly (`runner/session-commit.ts:49-58` uses
  `session.gridWorld.rollupCache`), so the prior audit's telemetry complaint is resolved.

**Effect.** Minor per-read CPU/allocation waste, one dead memo surface, and an unbounded registry
array that conflicts with `lat.md/design-decisions#Resource discipline`.

**Proposed fix (text only).**
1. Compact `liveCaches` inside `liveRollupCaches()` (`:70-77`) by filtering in place, so its length
   tracks live worlds rather than all worlds ever created. Keep `WeakRef` semantics and the cache
   scope string.
2. Add field-identity-keyed nested storage (e.g. `WeakMap<FieldGrid, Map<'layer|zone', entry>>`)
   alongside or inside `RollupCache`, preserving `version` checks and `hits`/`misses`/`bumps`
   counters; avoid building the `:124` string on a hit.
3. Fold the two `zones.map` calls at `:173-178` into a single loop producing both means and acres.
4. Wire `cachedFieldRollup` into a real grid-read path (or delete it with its test spec updated)
   so the memo is not dead code. Do not change `markRollupDirty` cadence: every dirty bump must
   still force exactly one recompute (`tests/unit/parallel-rollup-cache.test.ts:60-82`).

**Before → after (projection, not measured).** One key string + two array allocations per field
rollup → zero key allocation and one array on warm hits; `liveCaches.length` → O(live worlds)
instead of O(worlds ever created). Values must remain `fieldRollup`/`zoneMean` results exactly.

---

## HP-06 — Medium — `executeCommand` still hashes the state three times

**Evidence.**
- `src/farmbench/engine/commands.ts:3` imports `canonicalHash`; `:77` hashes `state` for
  `stateHashBefore`, `:87` hashes `applied` for the `LOG-…` id suffix, `:110` hashes `next` for
  `stateHashAfter`. `hashEffects` at `:108` is separate and should stay.
- The earlier audit proposed switching these to `canonicalHashCached`; that symbol is now a
  pass-through (`canonical.ts:53-55`), so the proposed change would provide **zero** speedup. This
  finding is retained for completeness, not because it is on the tick path.
- Repo-wide search finds `executeCommand` only in tests (`tests/unit/engine/commands.test.ts:62,88,102,108,115`
  and `tests/unit/engine/wave-i-certifications-programs.test.ts:464`); it is a public CLI/API helper
  (`commands.ts:1`), not a dispatcher hot path. Severity is therefore **Medium**, downgraded from
  the earlier audit's High.

**Effect.** Three full serializations per command for external/API callers; no impact on standard
tick throughput in the current tree. Safe optimization requires the same immutability precondition
as HP-01 (OB-01).

**Proposed fix (text only).** After HP-01 establishes a proven bit-identical incremental hasher,
use it at `commands.ts:77,87,110`. When `dryRun` is true (`applied === state` at `:78` and
`next === applied` at `:84-85`), reuse one computed digest for both fields instead of hashing
twice, preserving the 8-character suffix. Add an equivalence test comparing all three log fields
before and after, and assert hashed objects are not mutated in place.

**Before → after (projection, not measured).** 3 full hashes/command → 1 full hash plus 2 cache
hits (or 1 hash total on dry-run). Digests must be identical.

---

## HP-07 — Low — tick system-set checks are O(n²) with a per-tick Set

**Evidence.**
- `src/farmbench/engine/tick.ts:61-63` already builds `SYSTEM_INDEX`, a `Map` from name to canonical
  index, at module load from `CANONICAL_SYSTEM_ORDER` (`:26-43`).
- `assertSameSystemSet` (`:113-127`) computes `systems.map` (`:117-119`) plus `expected.filter(... !actual.includes)` and `actual.filter(... !expected.includes)` (`:120-121`) — O(n²) for ~13–15 systems.
- `validateSystemOrder` (`:130-149`) allocates a fresh `Set` (`:132`) and tracks `seen` (`:138,146`),
  but the monotonic `index <= previous` check at `:141-145` already rejects duplicates given
  `SYSTEM_INDEX`: any repeated name has the same index and cannot be greater than `previous`.
- `runTick` (`:80-106`) calls both checks on every phase tick, so these are per-tick costs, though
  small relative to real tick work (`facade.ts#endPhase:266-268` notes invariant scans dominate).

**Effect.** Negligible CPU, but a clean, fully provable removal of redundant work.

**Proposed fix (text only).** Delete the `seen` Set at `:132,138,146`; keep `SYSTEM_INDEX`,
`index <= previous`, the unknown/clock checks at `:134-137`, and the exact error message at
`:142-144`. Replace `assertSameSystemSet`'s filter/includes with two `Set` lookups built once per
call, preserving the exact error text at `:123-125` and the same missing/extra ordering. Do not
remove either validation call from `runTick` — they are the comparability contract
(`lat.md/design-decisions#Comparability contracts`).

**Before → after (projection, not measured).** O(n²) → O(n); one fewer `Set` allocation per tick.
Behavior unchanged for all valid and invalid system sets.

---

## HP-08 — Low — `endPhase` rebuilds default options on cache hits

**Evidence.**
- `src/farmbench/engine/facade.ts:277-279` builds `cacheKey` and reads `SYSTEM_SET_CACHE` (`:39`,
  limit 16 at `:42`, clear-on-overflow at `:297-300`).
- `:280-293` constructs `defaultOptions` via `catalogSystemOptions(...)` and catalog spreads on
  **every** call, including a cache hit; `:294-301` selects `systems ?? cached ?? createStandardSystems(...)`.
- `:302-304` computes `resolvedExpected = expected ?? (systems === undefined ? standardSystemNames(defaultOptions) : undefined)`,
  so the cached path still pays for `defaultOptions` and `standardSystemNames`.

**Effect.** A few object/array constructions per tick; far below invariant/tick cost.

**Proposed fix (text only).** Store `{ systems, expectedNames }` in `SYSTEM_SET_CACHE` instead of
only the system array. On a cache hit with `systems === undefined && expected === undefined`, reuse
both fields and skip `catalogSystemOptions` and `standardSystemNames`. Keep the exact cache key at
`:277`, the 16-entry bound, and the `assertSameSystemSet` contract at `:87-89` of `tick.ts`.

**Before → after (projection, not measured).** Two factory calls and one 16-name array construction
avoided per cached tick; no state/hash change.

---

## HP-09 — Low — observation cache key serializes the full transcript

**Evidence.**
- `src/farmbench/engine/observe.ts:60-84` `observationCacheKey` maps over **every** transcript
  entry and joins `tick:round:errorCode:toolCalls` (`:65-73`) on every `cachedObservation` call
  (`:101`). The comment at `:62-64` explains why full content is included (callers may pass
  arbitrary arrays).
- `prompt.ts:409-414` uses only transcript lengths for its body cache key, so the two caches have
  different key contracts.
- `MAX_TRANSCRIPT_ENTRIES = 5_000` (`runner/limits.ts:19`) bounds the transcript, with trimming at
  `dispatcher-transcript.ts:105-109`, so the key cost is bounded but can still approach thousands
  of entries per read.

**Effect.** The cache meant to avoid observation rebuilds can itself do O(transcript) string work
per round. Correctness must not be traded away: a length-only key was explicitly rejected.

**Proposed fix (text only).** Precompute and store a monotonic transcript-content revision in the
session (or key the inner map by `FarmState` plus a transcript identity that changes only when the
array content changes), so `cachedObservation` avoids re-joining the whole transcript on every
read. Preserve the documented arbitrary-array correctness at `:62-64`: any content change must
produce a different key. If this cannot be guaranteed, keep the current key and record HP-09 as
accepted cost.

**Before → after (projection, not measured).** O(transcript length) string join per read → O(1)
revision lookup when callers pass the session-owned array; identical cache hit/miss decisions.

---

## HP-10 — Info — verified-working bounds and wired caches

No fix. These were re-read in current source and are intact:

- `facade.ts:39-42` `SYSTEM_SET_CACHE` (limit 16, clear-on-overflow at `:297-300`) and `NAV_CACHE`
  WeakMap (`:41`, used at `:336-347`); `dispatcher.ts:560-577` `snapshotCached` avoids rehashing
  identical state.
- `rng.ts:127-130` `prefixCache` bounded at 1,024 FIFO (`165-169`); `grid.ts#hashCells:291-331`
  hoists one `DataView` per layer (`:318-321`) instead of per cell; `kernels.ts#hashF32:78-92`
  reuses a single 4-byte scratch `DataView`.
- `lod.ts:34,83-117` implements `1 → 5 → 10` coarsening with `DEFAULT_MAX_GRID_MB = 256` and always
  emits a warning when degraded; `enforceLOD:69-80` throws if a degraded decision has no warning.
- `scoring.ts:809-821` shares one fold per basis for same-state scoring; `scoreFarmRun:796-836`
  still carries both bases as required by `lat.md/scoring#NAV and outcomes`.
- `rollup-cache.ts:89-95` clears entries on every dirty bump, and
  `tests/unit/parallel-rollup-cache.test.ts:60-82` proves a bump forces exactly one recompute.
- `session-commit.ts:49-58` reports the session's own rollup cache (prior telemetry finding fixed).

## HP-11 — Info — documentation drift on hash caching

- `lat.md/provenance-integrity.md:11` says `canonicalHashCached` "reuses unchanged subtrees"; it
  does not (`canonical.ts:53-55`). `lat.md/core-primitives.md:41` says `canonicalStringifyCached`
  "reuses serialization for hot paths"; its only current caller is `runner/reflection.ts:52`.
- `lat.md/code-quality-improvements.md:40` explicitly lists "hot-path cache/buffer optimizations"
  as **not applied**, which matches current source.
- These are documentation inaccuracies about implemented state, not performance defects. A later
  implementation that restores incremental hashing should update both doc lines in the same change,
  and only then. No doc edit is proposed in this analysis pass.

## Recommended order for a later implementation

1. HP-03 — freeze a seed-1 baseline and make gates fail closed, so everything else can be certified.
2. OB-01 — remove `createSession`'s in-place write; this is the precondition for HP-01/HP-06.
3. HP-01 — restore a proven bit-identical incremental hasher for `facade.ts#stateHash`.
4. HP-02 — wire `cachedObservation` into `get_observation` and add a one-fold NAV view.
5. HP-05, HP-04 — rollup registry compaction and RNG scratch/prefix work with explicit caps.
6. HP-07, HP-08, HP-09, HP-06 — low-risk cleanups, each with its own equivalence test.
7. HP-10, HP-11 — no action / doc sync only after the above lands.
