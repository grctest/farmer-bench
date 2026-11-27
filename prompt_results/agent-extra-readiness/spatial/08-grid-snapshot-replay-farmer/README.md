# Grid-snapshot-replay farmer — readiness audit index

Scope: one narrow systems lens — **do grid snapshots round-trip through a real SQLite commit and replay?** The audit runs fixed `--seed 1` realism runs through the dispatcher, captures a persisted grid record mid-season, stops, replays from that record, and compares restored rasters and final `stateHash` against the uninterrupted run. It does not audit profitability, varieties, grain trading, livestock, home life, succession, archive bundles, migration tooling, or ledger replay. The audit is provider-free: no live model was invoked.

## Probe setup

All observed results below are actual command/probe runs, not hand-authored report values. Environment: `bun` from `/workspace/.tools` (`1.4.4`; script footer reports Bun v1.3.14), `FARMBENCH_DATA_DIR=/tmp/opencode/probe-spatial-08`.

**External-edit note:** the live tree was being concurrently refactored during the audit (158 modified `src/` files; `src/farmbench/engine/observe.ts` cycled through a stray `}` and a duplicate `NAMED_DEADLINE_HORIZON_DAYS` import, and gained untracked `observe-views.ts`/`observe-alerts.ts`). The live tree could not parse. Per the operator instruction, the tree was mirrored to `/tmp/opencode/fb-mirror` (lean `src/` copy + config, `node_modules` symlink) and the last coherent committed `observe.ts` (`git HEAD d8f58d7`) was substituted **in the mirror only**. No workspace `src/` file was edited. All other mirrored sources are byte-identical to the live tree as of ~21:31 UTC. Probe artifacts total ~26 MB and were bounded with `snapshotRetention: 3`.

Probes actually executed:

| Probe | Command | Observed |
|---|---|---|
| Bun / env | `bun --version` | `1.4.4` (run footer `Bun v1.3.14`) |
| Smoke (live, pre-mirror) | `bun run farmbench smoke --seed 1` | failed to parse: observe.ts transient edits |
| Smoke (mirror) | `bun run farmbench smoke --seed 1` | `phasesAdvanced: 4`, stateHash `e4f7b0d0…` |
| Orientation + round-trip | `.probe-s08-core.ts` | `gridTickEnabled: true`, 1 gridded field `F-001`; observation has no snapshot/checksum/replay keys; only `get_grid_status`/`report_grid_outage` match grid-tool filters; round-trip checksum `319872dc…`, tamper → `RangeError: grid snapshot checksum mismatch` |
| Delta encoding | `.probe-s08-core.ts` | `encodeFieldDelta` → `RangeError: length cannot be negative` |
| Grid status / tool enumeration | `.probe-s08-orient.ts` | `get_grid_status` ok, `liveGrid: null` before first tick; six invented snapshot/replay tool names all rejected |
| Live SQLite commit | `.probe-s08-commit.ts` | 8 phase advances; **7 `grid_snapshot` rows** at snapshot ids 2–8; ~181–182 KB JSON/row; `readLatestGridSnapshots` → 1 record, checksum `4d15b42b…`; replay-seeded session restored matching checksum |
| Bounded replay fidelity | `.probe-s08-replay.ts` | mid tick 12 checksum `d3423490…`; tick-24 `stateHash` `c8fb32c6…` in both runs; grid checksum `cb79883e…` in both; stored-digest tamper → `PersistedDataError` |
| Full 365-day replay | `.probe-s08-year.ts` | 1460 ticks; final `stateHash` `f4f66a3b…` and grid checksum `635059e7…` identical uninterrupted vs replay-from-persisted; 3 retained grid rows; 64.8 s |
| Documented CLI run | `bun run farmbench run --seed 1 --ruleset realism_v1 --cellM 10` | 1460 steps, `finalHash: f4f66a3b…`, **zero new `.sqlite` files** |
| CLI replay | `bun src/farmbench/cli.ts replay <probe run dir>` | output keys: `catalogHash,createdAt,dayLogs,kind,runId,schemaVersion,score,snapshots,status`; **no grid keys** |

## Stage documents

1. [Orientation](01-orientation.md) — what an agent sees about snapshot ids, checksums, and replay paths under `--seed 1`.
2. [Snapshot](02-snapshot.md) — `snapshotFieldGrid` and the checksummed record shape.
3. [In-memory round-trip](03-in-memory-round-trip.md) — `restoreFieldGrid`, byte-identical rasters, and checksum-tamper rejection.
4. [Delta encoding](04-delta-encoding.md) — `encodeFieldDelta` dirty-chunk sorting, determinism, and its runtime failure.
5. [SQLite commit](05-sqlite-commit.md) — the live `endPhase` → `persistGridSnapshots` caller chain and observed rows.
6. [Persisted read](06-persisted-read.md) — `readLatestGridSnapshots`, hash verification, and ordering.
7. [Replay](07-replay.md) — stop/replay from the persisted record and the missing production wiring.
8. [Evidence and settlement](08-evidence-and-settlement.md) — 365-day observable evidence, CLI surface, and settlement verdict.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — persisted replay has no live caller: `readLatestGridSnapshots` is consumed only by a unit test and no production code passes `SessionOptions.gridSnapshots`, so the persisted grid record is write-only in production.
2. **High** — `encodeFieldDelta` throws `RangeError: length cannot be negative` on a freshly allocated grid and has zero callers; the documented field-level delta for replay is non-functional and advisory.
3. **High** — the documented CLI path `farmbench run --ruleset realism_v1` creates no run store, so a persona following the README commits no grid snapshots at all.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md`. Primary anchors: `lat.md/spatial-realism.md#Grid snapshots`, `lat.md/spatial-realism.md#Grid truth`, `lat.md/persistence-formats.md#Grid snapshots`, `lat.md/persistence-formats.md#Snapshot storage module`, `lat.md/persistence.md#Run store`, `lat.md/architecture.md#Run lifecycle`, `lat.md/simulation.md#Phase clock`, `lat.md/runner-internals.md#Concurrency and commit helpers`, `lat.md/runner-internals.md#Replay timelines and perturbation`, `lat.md/tools.md#Dispatcher sessions`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/cli-commands.md#Replay, timeline, and diff`, `lat.md/spatial-internals.md#Delta encoding`, `lat.md/provenance-integrity.md#Snapshot integrity`.
