# Field-delta-codec farmer — readiness audit index

Scope: one narrow systems lens — **is the live `GridChunkDelta` (`grid-chunk-delta-v1`) replay codec what persistence actually uses, and does it work end-to-end through the public tool surface and a fixed-seed 365-day season?** The audit adopts a profit-seeking `--seed 1` agent persona, reads the non-test design docs, runs the mandated probes, traces every live caller chain, and checks what an agent can observe and settle. It deliberately does **not** audit broad farm profitability, livestock/home life, succession, archive bundles, migrations, or ledger replay except where a grid delta changes them. Out of scope by section 5: farmer home life and post-death succession planning.

Bottom line: the premise is false in both directions. Persistence does **not** use `grid-chunk-delta-v1` (it writes full-raster `GridTickSnapshot` records), the bench `grid-delta-v1` codec is **not** the persistence path either, and the documented field codec is **broken at every default LOD** (throws at `cellM 1`/`10`, silently loses 1712 of 6480 cells at `cellM 5`) with **zero production callers**. Replay never restores rasters at all.

## Probe setup

Environment: `export PATH="/workspace/.tools:$PATH"` (default `bun` is broken); `export FARMBENCH_DATA_DIR=/tmp/opencode/probe-spatial-15` (unique dir, probe artifacts kept there only). No live model provider was invoked. Source tree was **not** modified. Probe scripts live at `/tmp/opencode/probe-spatial-15/*.ts` and import the live `/workspace/farmer-bench/src/...` modules directly. `src/` mtimes were checked before/after (`grid-tick.ts` 2026-11-22 06:04, `snapshot-delta.ts` 2026-11-16 01:12) — no transient external edit affected these results.

| Probe | Command | Observed result |
|---|---|---|
| Environment sanity | `bun --version` | `1.4.4` |
| Env sanity (mandated) | `bun run farmbench smoke --seed 1` | `smoke_completed`, `phasesAdvanced: 4`, `stateHash: e4f7b0d0…` |
| Mandated unit probe | `bun test tests/unit/engine/grid-tick-wiring.test.ts` | **17 pass / 0 fail** (8246 expects, 23.91s) — passes only because it marks **one** full chunk |
| Realism 365-day run | `bun run farmbench run --seed 1 --ruleset realism_v1 --cellM 5` | 1460 steps, `finalHash: 07681afc…`, `navCents: 10710290`; data dir stays empty (nothing persisted) |
| Codec probe A | `bun /tmp/opencode/probe-spatial-15/p15-codec.ts` | grid 40×162, 6480 cells, 3 chunks; `encodeFieldDelta` returned `grid-chunk-delta-v1` with `chunkLens [2560,2560,1360]`; snapshot record has **no** `kind`, 18 full layers |
| Codec probe B | `bun /tmp/opencode/probe-spatial-15/p15-codec2.ts` | two calls byte-identical (`checksum 335a74e6`); round-trip **4768 exact / 1712 wrong** (tail zeros); codec payload carries 4768 floats vs 6480 declared; checksum/base-length tamper rejected |
| LOD matrix | `bun /tmp/opencode/probe-spatial-15/p15-throw.ts` | `cellM 1` (52 chunks): `RangeError: length cannot be negative`; `cellM 5` (3 chunks): silent truncation; `cellM 10` (2 chunks): `RangeError: length cannot be negative` |
| Persistence/orientation probe | `bun /tmp/opencode/probe-spatial-15/p15-persist.ts` | `get_grid_status` keys `[activeOrders,dirtyZones,fieldId,grid,liveGrid]`; `liveGrid` `[cellM,checksum,moistureMm,zoneMoistureMm]`; `hasSnapshotId/hasLayer/hasDirtyChunkIds: false`; stored row has no `kind`, `hasFullLayers: true`, hash matches; manual read→restore checksums equal |
| Caller matrix (static) | grep over `src scripts tests` | `encodeFieldDelta`/`decodeFieldDelta` only at definitions + `tests/unit/engine/grid-tick-wiring.test.ts`; `readLatestGridSnapshots` only at definition/store facade + `tests/unit/persistence/run-store.test.ts:440`; bench codec only in `scripts/bench/parallel-bench.ts`, `tests/unit/parallel-determinism.test.ts`, and the dead field wrappers |

## Stage documents

1. [Orientation](01-orientation.md) — what an agent can see about snapshot ids, checksums and a replay path before acting.
2. [Dirty chunks](02-dirty-chunks.md) — whether a tick marks correct 2D grid chunks dirty, and for which layers.
3. [Field delta encode](03-field-delta-encode.md) — sorted dirty chunks, per-chunk lengths, deterministic payload, and the observed corruption/throw.
4. [Field delta decode](04-field-delta-decode.md) — base-untouched restore, geometry/checksum rejection, reachability.
5. [Persistence call](05-persistence-call.md) — the live writer and which codec record it actually stores.
6. [Bench codec check](06-bench-codec-check.md) — `snapshot-delta.ts` as a bench helper vs the persistence path.
7. [Replay](07-replay.md) — stop-and-replay of a seeded season; rasters and final state hash.
8. [Evidence and settlement](08-evidence-and-settlement.md) — what the 365-day year and unit tests actually prove.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — `encodeFieldDelta` is broken at every default LOD (`cellM 1/10` throw `RangeError: length cannot be negative`; `cellM 5` silently loses 1712/6480 cells) and has zero live callers.
2. **Critical** — persistence writes full-raster `GridTickSnapshot` records, not the documented `grid-chunk-delta-v1`; the bench `grid-delta-v1` codec is also not on the persistence path.
3. **High** — `get_grid_status` exposes no snapshot id, layer, or dirty-chunk ids, and replay never restores rasters, so a codec mismatch or lost chunk is undetectable and unrecoverable through the public surface.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md` (excluded `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`). Primary anchors: `lat.md/spatial-realism.md#Grid truth` (line 17 advertises `encodeFieldDelta` "for replay") and `#Grid snapshots` (25–29); `lat.md/spatial-internals.md#Delta encoding` (31–35); `lat.md/persistence-formats.md#Grid snapshots` (31–35); `lat.md/persistence.md#Run store`; `lat.md/runner-internals.md#Concurrency and commit helpers` (53 names `snapshotSessionGrid`); `lat.md/cli-and-operations.md#Replay and reporting`; `lat.md/tool-catalog.md#Observation and memory`; `lat.md/simulation.md#Phase clock`.
