# Stage 8 — Evidence and settlement

**Question (prompt §3.8):** does a fixed-seed 365-day year produce observable evidence that
isolation holds, or is it only asserted in tests?

## What the committed artifacts claim (committed-doc)

- `lat.md/spatial-realism.md#Grid truth`: `gridLiveChecksum` hashes live bytes so a dropped zone
  write shows immediately; 1,460 slices per year.
- `lat.md/validity-evidence#Baselines`: `docs/reference/scripted-year-baseline.json` records a
  deterministic 365-day scripted result for three fixed seeds and is recomputed by
  `scripts/check-reference-year.ts` (seeds unprofitable). This is a whole-year reproducibility
  artifact, **not** a two-session isolation probe.
- `lat.md/runner-internals#Concurrency and commit helpers`: `sessionSpatialTelemetry` adds a live
  checksum and roll-up cache stats; `lat.md/tool-plumbing#get_grid_status entry`: the tool reports
  snapshot layers/dirty chunks and live checksum.

## Source-verified evidence surface

- **Observable per session:** `get_grid_status` surfaces `liveGrid.checksum`, `liveGrid.liveChecksum`,
  `liveGrid.cache.{scope,version,bumps}`, `moistureMm` and per-zone means (`tools/registry/grid.ts:99-126`).
  `get_observation` carries operator telemetry internally but drops spatial fields (Stage 1).
  Attempt manifests carry `operatorTelemetry` including `spatial.checksum` and cache stats
  (`season/attempt.ts:697`, `dispatcher.ts#sessionOperatorTelemetry:611-663`).
- **Test coverage (read, not run):** `tests/unit/parallel-rollup-cache.test.ts#two-session world isolation`
  (`:121-164`) creates two sessions with **different** seeds (`rollup-isolation-a`/`-b`, `:125,131`),
  interleaves four `end_phase` calls, asserts different state hashes and live checksums, asserts a
  `markRollupDirty` on A leaves B's bumps unchanged (`:145-153`), and mutates A's moisture directly
  and checks B's checksum unchanged (`:154-160`).
  - This test **never** uses the same seed and field, never commits a zone, and never reads
    `get_grid_status`. It therefore does not exercise the F1 leak or the F2 global-stats leak.
  - `notifyZoneCommits` test (`:112-118`) checks only the global cache bump; it does not assert that
    other world caches are untouched.
- **Named probes are not isolation probes (static evidence):**
  - `bun run farmbench smoke --seed 1` → `cli/commands/smoke.ts#runSmokeCommand`: clock-only, no
    sessions/worlds/tools (Stage 1).
  - `bun scripts/bench/parallel-bench.ts`: imports shard kernels, `nightCloseSync`,
    LOD and delta codecs; it has **no** import of `rollup-cache.ts` or `createGridWorld`, and its
    rasters are synthetic `Float32Array`s shared across worker counts (`parallel-bench.ts:14-35,
    133-134, 227-258`). It proves worker-count night-close determinism, not world/cache isolation.
  - Per operator constraint, these were **not re-probed** at runtime; conclusions are static.

## Verdict on stage 8

The year-long loop is reproducible and checksums are observable, but **isolation is only partially
asserted in tests and is not exercised by either named probe**. The one two-session assertion uses
different seeds and direct mutation, so the exact persona scenario (same seed/field + zone commit) is
uncovered. There is no fixed-seed dispatcher/script probe in the repository that opens two sessions
on `--seed 1` and compares `get_grid_status` checksums/cache versions.

## How to fix

- Add a fixed-seed (e.g. `seed = '1'`) dispatcher-level regression that opens two sessions, commits a
  zone in A via a real work order, then compares B's `get_grid_status` `liveChecksum`,
  `cache.version`/`bumps` and `liveGrid.lod` before/after — asserting B is unchanged.
- Make `parallel-bench.ts` (or a new `scripts/bench/grid-isolation-bench.ts`) create two
  `createGridWorld()` instances and report both checksums/cache stats; keep the existing
  worker-parity bench as-is.
- Fix F1/F2/F4 first; otherwise such a probe would be expected to fail.

**Findings:** F1, F2, F4, F8.
