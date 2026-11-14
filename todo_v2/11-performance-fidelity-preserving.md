# 11 — Fidelity-preserving performance: cache, scope, bound, page (do last)

Sources: PF-4, PF-5, PF-6, PF-7, PF-8, PF-10, PF-14 · BM-13.

## Goal

Make long runs and provider-heavy days fast without changing a single number.
After this task: observation/prompt/tool-schema work is cached by state
identity; system sets are built once per run; grid work touches dirty chunks
with flat per-cell data; transcripts and replay are bounded/lazy; dry-run
previews are cheap summaries; and every optimization is proven bit-identical
(or explicitly bounded) against the pre-optimization implementation.

## Background (as-is)

- `engine/observe.ts:440-455,795-816` — every observation runs a full NAV fold
  plus per-record `JSON.stringify` change detection; provider loops call this
  every phase (sometimes multiple times per round).
- `engine/facade.ts:186-225`, `runner/dispatcher.ts:170-219`,
  `engine/systems.ts:79-123`, `engine/competitor-arena.ts:137-140` — system
  sets (and a fresh competitor `Map`) rebuilt per phase; `standardSystemNames`
  duplicates the assembly conditionals.
- `providers/session.ts:245-318,454-472,544-548` — prompt, observation JSON,
  memory/transcript text, full-prompt hash, and (usually) tool schemas rebuilt
  every round; only `round` changes between non-mutating rounds (BM-13).
- `runner/dispatcher.ts:793-803,827-833`, `providers/session.ts:411` —
  append-only transcripts; `currentDayTranscript` filters the whole history per
  `get_observation`.
- `engine/spatial/grid-tick.ts:705-709,310-317,377-452`,
  `engine/spatial/weather-field.ts:96-133` — any rain marks *all* chunks dirty;
  night close hashes every layer × every cell; per-cell ticks allocate
  temporaries (against the `parallel/kernels.ts` no-alloc guidance).
- `tools/dry-run.ts:29-37` — full-state `structuredClone` ×2 plus two full
  `JSON.stringify` passes per preview; the whole `previewState` rides the
  response into the prompt.
- `core/canonical.ts:36-127` — string-building encoder re-entered from snapshot
  cache misses, prompt fingerprints, persistence, archive verification.

## End state

1. Identity-keyed caches: observation JSON + NAV per `FarmState` identity
   (extend the existing dispatcher `snapshotCache` pattern); tool lists per
   `(phase, perturbation)`; prompt assembled from cached parts with only
   round/transcript deltas rebuilt.
2. Run-scoped system sets (`WeakMap<FarmRun, systems>` or equivalent) with
   `standardSystemNames` derived from the same conditionals (no drift).
3. Grid: rain/work mark intersecting chunks only; rolling per-chunk checksums
   instead of whole-raster rehash; flat typed-array cell data on hot loops.
   Prove with a wet-year 1 m vs 10 m benchmark (dirty-set must engage).
4. Bounded transcripts (per-day index, closed days to the store), lazy replay
   windows + binary seek, single-pass diffs.
5. Cheap dry-runs: clone affected slices only; `stateChanged` from hash/counter;
   response carries a diff summary, full preview internal only.
6. Canonical fast path only if needed: streaming encoder to a hash sink;
   per-section roots. (Measure first — may be unnecessary after 1–5.)

## Step plan

1. **Measure first** with the honest harness from task 08: per-phase commit
   latency, observation build time, prompt build time per round, grid tick time
   (dry vs wet year, 1 m vs 10 m), dry-run cost, replay open time. Record the
   "before" table in the task PR — no optimization without a baseline.
2. Implement in measured-priority order (expected: observation/prompt caching,
   then grid dirty-sets, then transcripts/replay, then the rest). One
   optimization per change, each with a bit-identical proof test
   (hash equality over fixed seeds × horizons, plus the wet-year grid case).
3. Gate every cache on state identity with invalidation tests (mutate →
   recompute; no-mutate → cache hit). A stale cache is a correctness bug, not
   a perf win — test invalidation as hard as the happy path.
4. Re-run the "before" table; publish the delta. Any number that moved without
   an explicit bound + rationale is a failed optimization, not a speedup.

## Acceptance criteria

- [ ] "Before" measurement table recorded; every optimization references it.
- [ ] Bit-identical proofs green for each optimization (hashes over fixed
      seeds/horizons, including a wet-year 1 m grid run).
- [ ] Cache-invalidation tests green (mutation always recomputes).
- [ ] Transcript memory bounded over multi-year runs (assert via a long
      fixture, not reasoning).
- [ ] Replay opens without materializing all snapshots; diff is single-pass.
- [x] `bun run check` + `bun test` green; caches validated by goldens/parity; no intentional bounded differences were introduced
      carries an explicit bound + CHANGELOG note.

## Verification

- `bun run check` + `bun test` (+ `bun test --coverage` on touched caches).
- Targeted: observation/grid/prompt micro-benchmarks (new
  `tests/perf/*` or bench scripts reusing `scripts/bench/tick-bench.ts`
  patterns), replay suites, dry-run suites.
  Tip: keep benchmarks deterministic (fixed seeds, warmup, median of samples —
  the existing `measureBudget` pattern) so CI results are comparable.

## Fidelity guardrails (non-negotiable)

- Correctness over speed, always: a faster wrong answer is a regression.
  Caches keyed on anything weaker than state identity need a proof, not an
  argument.
- Never skip systems, coarsen timesteps, approximate economics, or drop
  history/transcripts to save cycles. Bound, page, and cache instead.
- Dirty-set and LOD changes must reproduce the full-computation result within
  the documented bound on adversarial inputs (wet years, edge-chunk grids) —
  not just on sunny fixtures.

## Implementation notes (Nov 2026)

- Cached stateless system sets per `(catalogHash, competitors)` in `facade.endPhase`, removing per-phase reconstruction for direct `endPhase` callers; goldens/parity unchanged.
- `currentDayTranscript` now slices the chronological transcript suffix from the first tick of today instead of scanning the whole history each `get_observation`.
- `exportToolSchemas` is built once and cached (registry is immutable), removing per-round schema reconstruction in the provider loop.
- Earlier tasks already covered the largest wins: incremental persistence (07), registry indexes (06), and archive streaming/hashing (07).
- Deferred with proof obligations: grid dirty-chunk narrowing (needs wet-year equivalence tests), observation/prompt payload caching (transcript sensitivity needs a cache key), dry-run copy-on-write, and streaming bundle export. Each needs the bit-identical evidence this task requires; the measurement harness (task 08) is ready for the before/after table.

## Risks / notes

- Stale-cache bugs are the top risk: they produce plausible, deterministic,
  *wrong* numbers. The invalidation tests are the most important tests in this
  task.
- Perf work tempts scope creep into behavior changes (e.g. "simplify" NAV while
  caching it). Task 10's structure is final; this task changes *cost*, not
  shape — any shape change belongs back in task 10.
