# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that LOD coarsening is bounded, warned, and replayable, or are the helpers advisory-only?

## Intended contract (docs)

`lat.md/spatial-realism.md#Grid truth:15-17` promises rasters advance on a fixed grid cadence in dirty chunks with a downgrade warning; `lat.md/simulation.md#Phase clock:7-11` bounds replayable delays to the four-phase clock; `lat.md/design-decisions.md#Resource discipline:49-53` promises bounded grids; `README.md:14` advertises `--ruleset realism_v1` with `--cellM 1|5|10`. `lat.md/spatial-internals.md#Level of detail` and `#Delta encoding` are the contracts under audit.

## What works

- A fixed seed does produce a full, deterministic year: `bun run farmbench run --seed 1 --ruleset realism_v1 --cellM 10` → exit 0, 1460 steps, `finalHash f4f66a3bb3fac8a8aba47ee127b30d75fa67b7267835ec6b3d82a20e68909e43`, `navCents 10707059` in ~65 s. The dispatcher season probe independently reached 1460 ticks and the *same* hash `f4f66a3b…`, so the clock and state path are replayable at seed 1.
- With artificially enlarged geometry the whole loop does light up: `s09-season-evidence.json` `short-oversized-c1` shows `finalStatsSample.cellM: 5`, `lodDegraded: true`, `lodNoticeSeenInState: 1` on day 1, and `lodVisibleInEndObservation: true`. Bounded coarsening and warning reach are real behaviors of the engine, not fiction.

## What is broken or missing for an AI agent

- **Zero LOD evidence in the shipped 365-day season.** The full-year default-c10 probe recorded `lodNoticeSeenInState: 0`, `sampledTicksWithDegradedStats: 0`, `lodVisibleInEndObservation: false`, `finalStatsSample: {cellM:10, lodDegraded:false, cells:1620}`. The CLI output has no grid/LOD keys. A persona running the documented command cannot observe coarsening at all: default F-001 is 200×809 = 161,800 cells = 16.66 MB at 1 m, 15× below the 256 MB cap.
- **The documented default 1 m year is impractical at seed 1 here.** `bun run farmbench run --seed 1 --ruleset realism_v1 --cellM 1` did not finish within 580 s (SIGTERM after only `run started`), while 10 m finished in 65 s — so the resolution an agent would actually try before expecting a downgrade is the one it cannot afford to play.
- **Replayability of coarsened deltas is not settled.** The linear codec round-trips (stage 7), but `encodeFieldDelta` throws, `decodeFieldDelta` has no caller, `computeDirtyChunks` is bench/test-only, and persisted snapshots use full rasters with no production read-side replay seam. "Keeps dirty-chunk delays replayable" is therefore **advisory-only** on every shipped path.
- **No settlement effect.** LOD downgrades post no ledger entry, score adjustment, or NAV bucket; the seed-1 year ends on the same hash as a run with no LOD logic. Consistent with `lat.md/engine-support.md#Advisories and evidence` ("advisory reports … without NAV effect"), but the docs present LOD as a memory *guard*, so an agent cannot tell whether coarsening protected the run or merely annotated it.

## Fix

1. Make the guard reachable from the agent surface: expose `maxGridMB`, `estimateGridMB`, and the LOD decision through `get_lod_status` (stage 1) plus a CLI flag (`--max-grid-mb`) so a persona can legitimately drive `1 → 5 → 10` without editing state.
2. Make the evidence durable and observable: add the `lod` view to `buildObservation` (stage 4), emit a per-season LOD summary in `farmbench run` output (`downgrades: [{fieldId, requestedCellM, enforcedCellM, estMB}]`), and add a bound assertion to `src/farmbench/validity/performance.ts#runPerformanceProfile`.
3. Close the replay loop: fix and wire `encodeFieldDelta`/`decodeFieldDelta` (stages 6–7) and add a seed-1 regression that a coarsened grid replayed from a delayed snapshot yields a bit-identical raster and the same terminal hash.

## Evidence citations

`README.md:14,43-45`; `lat.md/spatial-realism.md#Grid truth:15-17`, `#Grid snapshots:25-29`; `lat.md/simulation.md#Phase clock:7-11`; `lat.md/design-decisions.md#Resource discipline:49-53`; `lat.md/engine-support.md#Advisories and evidence:13-17`; `--seed 1` probes `s09-season-evidence.json`, `s09-lod-helpers.json`, `s09-delta-codec.json`, and CLI runs captured under `/tmp/opencode/probe-spatial-09/`.
