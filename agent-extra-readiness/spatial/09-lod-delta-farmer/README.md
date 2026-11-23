# LOD-delta farmer — readiness audit index

Scope: one narrow systems lens — **is LOD coarsening live, bounded, warned, and replayable through the public tool surface and a fixed-seed 365-day season?** The audit adopts a provider-free agent that sizes a grid past `DEFAULT_MAX_GRID_MB`, drives the `1 → 5 → 10` ladder, looks for its own downgrade warning in the morning briefing, and tries to replay dirty-chunk deltas from a delayed point. It does not audit varieties, grain trading, livestock, home life, succession, thread-pool throughput, snapshot storage schemas, or marketing. No live model provider was invoked.

## Probe setup

All observed results below are actual command/probe runs, not hand-authored report values. Environment: `bun` from `/workspace/.tools` (v1.4.4), `FARMBENCH_DATA_DIR=/tmp/opencode/probe-spatial-09`. `bun run farmbench smoke --seed 1` → `phasesAdvanced: 4`, stateHash `e4f7b0d0…`; every probe parsed and ran successfully, so **no mirror was needed**. Other processes were concurrently editing `src/` (many files modified relative to HEAD; the two LOD-critical helper files `lod.ts` and `snapshot-delta.ts` were clean, and all LOD code paths in `grid-tick.ts` were unchanged by those edits), and a concurrent agent probe (`/tmp/opencode/probe-spatial-02/p06-callers.ts`) was observed running. This audit edited no `src/`, `tests/`, or `lat.md/` file. Probe scripts and raw JSON are kept in [`probes/`](probes/) (small: 5 scripts, 5 JSON files, 1 caller-matrix text).

| Probe | Command | Observed |
|---|---|---|
| Environment / smoke | `bun run farmbench smoke --seed 1` | `phasesAdvanced: 4`, stateHash `e4f7b0d0af969c2f…` |
| LOD helpers | `bun .../probes/s09-lod-helpers.ts` | `DEFAULT_MAX_GRID_MB: 256`, `GRID_ESTIMATE_LAYERS: 27`; 1→5→10 ladder correct; **top rung silent**: `base1mCells 4e8`, estMB `411.987 > 256`, `cellM 10`, `degraded:false`, `warning:null` |
| Warning reach | `bun .../probes/s09-warning-reach.ts` | default 200×809 → no notice, `estMB 16.66`; oversized 3000×3000 → `GRID_LOD_DOWNGRADE` notice, warning present in `buildObservation`/`get_observation`; `get_grid_status` shows `grid.cellM:1`, `liveGrid.cellM:5`, **no warning field**; after 121 notices the LOD code is evicted (`lodStillVisible:false`, 100 kept) |
| Delta codec | `bun .../probes/s09-delta-codec.ts` | `computeDirtyChunks` → `[1,5,9]` sorted/complete; `encodeDelta` sorted, checksum `ef39b997`, deterministic across calls; `decodeDelta` bit-identical, tamper → `RangeError: delta checksum mismatch`; **`encodeFieldDelta` → `RangeError: length cannot be negative`** |
| Memory accounting | `bun .../probes/s09-memory-accounting.ts` | 29 Float32Arrays/cell allocated vs 27 counted; actual `17.899 MB` vs estimate `16.665 MB` (ratio `1.0741`) |
| Season evidence | `bun .../probes/s09-season-evidence.ts` | full-year `--cellM 10`: 1460 ticks, hash `f4f66a3b…`, **0 LOD notices**, `lodDegraded:false`; oversized 12 ticks: downgrade to `cellM 5`, notice on day 1, warning visible |
| Documented CLI year | `bun run farmbench run --seed 1 --ruleset realism_v1 --cellM 10` | exit 0 in ~65 s, 1460 steps, `finalHash f4f66a3b…`, `navCents 10707059`, no LOD keys in output |
| 1m CLI year | `bun run farmbench run --seed 1 --ruleset realism_v1 --cellM 1` | did not finish within 580 s (SIGTERM); only `run started` logged — 1 m grids make the documented default realism year impractical here |
| Static caller matrix | `grep -rn ... src scripts tests` → [`probes/s09-caller-matrix.txt`](probes/s09-caller-matrix.txt) | `lodBriefingWarning`, `enforceLOD`, `gridMemoryMBForEstimate`, `computeDirtyChunks`, `encodeFieldDelta`, `decodeFieldDelta` have **no production caller**; `decideLOD`/`estimateGridMB` live only via `grid-tick.ts` |

## Stage documents

1. [Orientation](01-orientation.md) — what the agent sees about cellM and the downgrade warning under `--seed 1`.
2. [Memory estimate](02-memory-estimate.md) — `estimateGridMB` past `DEFAULT_MAX_GRID_MB`, projection correctness and bound.
3. [Bounded coarsening](03-bounded-coarsening.md) — `decideLOD` ladder, the 10 m rung, and degraded marking.
4. [Warning reach](04-warning-reach.md) — `lodBriefingWarning`, the notice path, and observation durability.
5. [Dirty chunks](05-dirty-chunks.md) — `computeDirtyChunks` vs the live `DirtyChunks` bitset.
6. [Delta determinism](06-delta-determinism.md) — `encodeDelta` sorting, base64, checksum, and field-level wrapper.
7. [Round-trip](07-round-trip.md) — `decodeDelta` fidelity and the missing replay path.
8. [Evidence and settlement](08-evidence-and-settlement.md) — fixed-seed 365-day evidence and settlement verdict.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — `decideLOD` silently exceeds `maxGridMB` at the 10 m rung (`degraded:false`, `warning:null` at 412 MB > 256 MB), so the memory guard is neither bounded nor warned when it matters most.
2. **High** — the LOD warning is one-shot and evicted by the 100-notice observation window; an agent that misses the first briefing never sees its own downgrade, and `get_grid_status` reports a stale `cellM` with no warning.
3. **High** — the documented field-level replay delta `encodeFieldDelta` throws `RangeError: length cannot be negative` and has no live caller; `computeDirtyChunks`/`encodeDelta` are not on any production replay path.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md` (test docs, `plans/`, `deferred/`, `lat.md/.cache/**` excluded). Primary anchors: `lat.md/spatial-internals.md#Level of detail`, `lat.md/spatial-internals.md#Delta encoding`, `lat.md/spatial-realism.md#Grid truth`, `lat.md/spatial-realism.md#Grid snapshots`, `lat.md/simulation.md#Phase clock`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tools.md#Observations`, `lat.md/design-decisions.md#Resource discipline`, `lat.md/catalog#Run configuration`, `lat.md/runner-internals.md#Concurrency and commit helpers`, `lat.md/persistence-formats.md#Grid snapshots`.
