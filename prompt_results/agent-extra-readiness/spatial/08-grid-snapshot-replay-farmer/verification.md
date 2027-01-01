# Verification

Re-derived on 2026-12-29 against the current `src/` and `lat.md/` tree, `realism_v1` ruleset, seed `1`. Bun 1.5.0.

## Method

1. Read `README.md` and the non-test `lat.md` docs (full list below); no `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**`.
2. Traced every helper named by the prompt to live callers with `rg` (table below).
3. Ran five short fixed-seed (`--seed 1`) probes under `probes/`, all through the public dispatcher (`invokeTool`) and, where persistence is needed, a real `createManagedRun` SQLite store.

## Docs read

`README.md`; `lat.md/architecture.md`, `spatial-realism.md`, `persistence-formats.md`, `persistence.md`, `simulation.md`, `spatial-internals.md`, `tool-plumbing.md`, `tool-catalog.md`, `tool-domains.md`, `runner-internals.md`, `runner-scripts.md`, `season-workflows.md`, `state-model.md`, `invariants.md`, `design-decisions.md`, `scoring.md`, `provenance-integrity.md`, `testing.md`, plus the remaining non-test `lat.md/*.md` pages for cross-references.

## Probes executed

| Probe | Result | Captured output |
|---|---|---|
| `probe-01-orientation.seed1.ts` | tools: `get_grid_status`, `report_grid_outage` only; `buildObservation` mentions grid/snapshot/checksum/replay = all false; after one `end_phase`: `snapshotId: 2`, 18 snapshotLayers with delta checksums + dirty chunks, liveChecksum `b657016d` | `probes/probe-01-orientation.seed1.out` |
| `probe-02-roundtrip.seed1.ts` | 161,800 cells × 18 layers, `checksum 203e0863`, `checksumV2 c716e28d`; restore byte-identical, live checksum `c0730ab2` before/after; tampered `checksumV2`, dropped layer, tampered v1 checksum all throw | `probes/probe-02-roundtrip.seed1.out` |
| `probe-03-delta.seed1.ts` | tick 1: 52/52 dirty chunks sorted, deterministic within a run and across replays, `decodeFieldDelta` == live; 18 layer deltas; after Night close: 0 dirty chunks (clean skipped) | `probes/probe-03-delta.seed1.out` |
| `probe-04-sqlite.seed1.ts` | `grid_snapshot` rows: 0 at open, 4 after 3 phases (snapshot ids 2..5); newest `{id:5,tick:4}`; record tamper throws; synthetic field order `F-000, F-001`; replay checksum `c0730ab2` == live | `probes/probe-04-sqlite.seed1.out` |
| `probe-05-replay.seed1.ts` | newest-frame restore == live; **cross-frame replay from tick 0 + newest records → grid `2cf6d3d8` vs live `c0730ab2`** while `stateHash` matches; no-grid replay matches; zero-advance resume trivially matches | `probes/probe-05-replay.seed1.out` |

## Source symbol anchors and live callers

| Symbol | File | Live callers in `src/` |
|---|---|---|
| `snapshotFieldGrid` | `engine/spatial/grid-tick.ts:1981` | `runner/session-commit.ts:28` (`snapshotSessionGrid`) → `commitSessionPhase` → `run-store.ts` commitPhase → `snapshot-storage.ts:107` |
| `restoreFieldGrid` | `engine/spatial/grid-tick.ts:2002` | `persistence/grid-snapshots.ts:243`; `runner/dispatcher.ts:445` (`createSession` `gridSnapshots`) |
| `encodeFieldDelta` | `engine/spatial/grid-tick.ts:2126` | **zero production callers** (tests only) — F-05 |
| `encodeRecordFieldDelta` | `engine/spatial/grid-tick.ts:2149` | `persistence/grid-snapshots.ts:78` (`persistGridSnapshots`) |
| `decodeFieldDelta` | `engine/spatial/grid-tick.ts:2177` | `persistence/grid-snapshots.ts:246` |
| `persistGridSnapshots` | `persistence/grid-snapshots.ts:40` | `persistence/snapshot-storage.ts:107` (`writeSnapshotImpl`) |
| `readLatestGridSnapshots` | `persistence/grid-snapshots.ts:86` | `run-store.ts:658`; `tools/registry/grid.ts:175`; `cli/commands/replay.ts:224,365,519`; `_elysia/.../manager.ts:888,1973` |
| `restoreGridSnapshotsForReplay` | `persistence/grid-snapshots.ts:228` | `cli/commands/replay.ts:508` |
| `commitSessionPhase` | `runner/session-commit.ts:77` | `runner/phase-advance.ts:162,204` |
| `invokeTool` | `runner/dispatcher.ts:961` | dispatcher loop / tests; no replay action |
| `buildObservation` | `engine/observe.ts:5509` | dispatcher/runner prompt path; no grid fields |

## lat.md references resolved

| Reference | Resolved |
|---|---|
| `lat.md/spatial-realism.md#Grid snapshots` | yes |
| `lat.md/persistence-formats.md#Snapshot storage module` | yes |
| `lat.md/persistence-formats.md#Grid snapshots` | yes |
| `lat.md/architecture.md#Run lifecycle` | yes |
| `lat.md/simulation.md#Phase clock` | yes |
| `lat.md/spatial-internals.md#Grid IO` | yes |
| `lat.md/tool-plumbing.md#get_grid_status entry` | yes |

## Year-scale limitation

A full 365-day dispatcher year was not run: one simulated day costs ~10-15 s in this environment (a no-op `end_phase` loop of 3 phases took ~15 s), so 365 days is hours. Year-scale evidence is limited to committed artifacts:

- `realism/bench/bench.json` — seed 1 full year: 1,460 ticks, 365 Night closes, 1 m cells, `finalStateHash a8713b8e…` (no grid snapshot/replay evidence).
- `docs/reference/scripted-year-baseline.json` — seed 1..3 full-year `finalHash` only (no grid fields).
- `tests/golden/noop-run.test.ts` — phase hash stability, not grid replay.

This limitation is repeated in `08-evidence-settlement.md`.

## What was not verified at runtime

- A full 365-day season's persisted grid replay (blocked by wall time; see above).
- The CLI `replay` subcommands end-to-end against a run directory produced by the full CLI; probes 04/05 reproduce their exact read/restore sequence in-process.
- Behaviour under `observability` levels below `full` (grid tool output projection through `projectObservation`/redaction paths).

## Post-implementation verification (2026-12-31)

Applied the fixes above and re-ran focused checks against the current tree (Bun 1.5.0). No full-suite or year-scale sweep was run.

| Command | Result | Notes |
|---|---|---|
| `bun test tests/unit/engine/grid-snapshot-replay-frames.test.ts` | **pass** (2 tests, 28 expect calls) | Per-snapshot restore exact per frame; opening frame has no grid rows; `verify_grid_replay` OK/persisted/matches/`NOT_FOUND`/`VALIDATION_ERROR`/no-store branches; `liveDeltas` uses `encodeFieldDelta`; observation `gridSnapshot` block |
| `bun test tests/unit/cli-replay-grid.test.ts` | **pass** (2 tests, 14 expect calls) | `replay --resume --until-day 2 --strict` restores the resumed frame's grid rows and reports `gridEqual: true` and matching persisted target checksum; `replay --probe` re-derives the tick-0 grid and matches the persisted target (`gridEqual: true`) |
| `bun test tests/unit/cli.test.ts -t "replay"` | **pass** (3 tests) | Existing replay CLI coverage still passes with the new output fields and equality fold |
| `bun test tests/unit/tools/registry-inventory.test.ts` | tool added (`verify_grid_replay`); canonical list still reports 15 other tool names added by concurrent work in the tree | `EXPECTED_TOOL_NAMES` updated with `verify_grid_replay`; the remaining 15 mismatches are outside this report's scope |
| `bun test tests/unit/tools/reference-drift.test.ts` | manifest tests **pass** (`toolCount` / file coverage); one pre-existing failure on `order_imagery` schema keys unrelated to this report | `docs/reference/tools*` regenerated via `bun run docs:tools` (547 schemas / 158 files) |
| `bun test tests/unit/tools/schema-surface.test.ts` | pre-existing failure: one read-only generated schema has 19 keys (>16); unrelated to `verify_grid_replay` (2 keys) | Not caused by these fixes |
| `bun test tests/unit/tools/schema-handler-parity.test.ts -t "global key vocabulary"` | `snapshotId`/`snapshot_id` added to `ALL_TOOL_ARG_KEYS`; remaining missing keys are from concurrent work outside this report | |
| `bunx biome check --write <10 touched files>` | **pass** (0 errors; 2 pre-existing `noShadow` warnings in `run-store.ts`) | |
| `bunx lat check` (filtered to touched sections) | no errors on `spatial-realism`, `persistence-formats`, `tool-plumbing` grid sections | `lat check` still reports 307 pre-existing repo-wide errors from other in-flight work |
| `bun prompt_results/.../probes/probe-01-orientation.seed1.ts` | **post-fix:** tool list contains `verify_grid_replay`; observation mentions `grid/snapshot/checksum/replay` = all true | original `probe-01-orientation.seed1.out` kept unchanged |
| `bun prompt_results/.../probes/probe-04-sqlite.seed1.ts` | **pass**: 4 `grid_snapshot` rows after 3 phases; newest restore checksum `82809653` == live; tamper detection and `F-000,F-001` ordering hold | current-tree checksum differs from the 2026-12-29 capture because of other in-flight simulation changes; restore still equals live |
| `bun prompt_results/.../probes/probe-05-replay.seed1.ts` | **pass**: newest restore matches live (`82809653`); scenario A (opening state + newest records), scenario B (no grid restore) and scenario C all now match the live grid checksum | original stored output kept unchanged |

### Behavior changes

- `replay --resume` and `replay --probe` now read grid rows for the resumed snapshot id (via `readGridSnapshotsForSnapshot`), not the newest snapshot; `replay --resume` and `--probe` outputs gain `gridEqual`, `persistedGridChecksum` and per-replay grid checksums, and `equal` now requires `gridEqual` when the target frame has persisted grid rows.
- `readSnapshotStates`/`listSnapshots` now include the `state_snapshot.id` in each returned entry.
- New read-only agent tool `verify_grid_replay` (observe domain, `*` phase) and a bounded `gridSnapshot` block on `buildObservation`.
- `encodeFieldDelta` now has a production caller (`verify_grid_replay` `liveDeltas`).
