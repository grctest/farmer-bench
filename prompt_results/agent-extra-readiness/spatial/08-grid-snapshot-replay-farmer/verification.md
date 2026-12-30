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
