# Prompt: The grid-snapshot-replay farmer

Audit of `prompts/extra-prompts/spatial/08-grid-snapshot-replay-farmer.md` through one lens: **grid snapshots round-trip through a real SQLite commit and replay**. Re-derived from the current tree on 2026-12-29, fixed seed `1`.

## Verdict

**Ready — all six findings are implemented and verified (2026-12-31).** In-memory round-trips and newest-frame persisted restore work; cross-frame persisted replay now restores the grid rows bound to the resumed frame and verifies the replayed world checksum against the persisted target frame; the agent has a read-only `verify_grid_replay` tool and a bounded `gridSnapshot` observation block; `encodeFieldDelta` is wired into the live verification seam.

- **Works:** `snapshotFieldGrid`/`restoreFieldGrid` reproduce all 18 rasters byte-identically and reject tampering; a real `end_phase` commits `grid_snapshot` rows in the same transaction as state, day log and transcript; `readLatestGridSnapshots` re-verifies the SHA-256 record hash; `restoreGridSnapshotsForReplay` reproduces the live grid checksum of the newest committed frame exactly; `readGridSnapshotsForSnapshot`/`restoreGridSnapshotsForSnapshot` restore any earlier frame's exact rasters.
- **Fixed:** `replay --resume --until-day` and `replay --probe` restore the grid rows for the frame they resume from (not the newest frame) and compare the replayed terminal grid checksum with the persisted target frame checksum, folding `gridEqual` into `equal`; the previous grid divergence while `stateHash` matched can no longer pass silently.
- **Added:** a dispatchable read-only `verify_grid_replay` tool restores the persisted snapshot (newest or explicit `snapshotId`), re-verifies checksumV2 and compares it with the live world, exposing live `encodeFieldDelta` dirty-chunk summaries; `buildObservation` publishes `gridSnapshot` with `snapshotId`, live `checksum`, field count and the `get_grid_status`/`verify_grid_replay` tool pointers.
- **Opening frame:** the tick-0 snapshot has no allocated grid and persists no grid rows; replay from it re-derives the grid deterministically from the seed (documented and surfaced by `verify_grid_replay`).
- **Not covered:** no live 365-day dispatcher year was run (see `verification.md` and `08-evidence-settlement.md`); year-scale limits are documented there. The pre-implementation audit evidence below is retained verbatim.

## Evidence summary

| Check | Result | Evidence |
|---|---|---|
| Orientation (tool surface sees snapshot id/checksum) | pass — observation `gridSnapshot` + `verify_grid_replay` tool | probe 01 re-run; `tests/unit/engine/grid-snapshot-replay-frames.test.ts` |
| Snapshot record built from live grid | yes | probe 01, `snapshotFieldGrid` |
| In-memory round-trip + tamper rejection | pass | probe 02 |
| Delta encoding deterministic + sorted; `encodeFieldDelta` live | pass; wired into `verify_grid_replay` `liveDeltas` | probe 03; frames test |
| Real SQLite commit writes grid rows | pass (4 snapshots × 1 field after 3 phases) | probe 04 |
| Persisted read verifies hash and orders by field | pass | probe 04 |
| Persisted restore matches live at newest frame | pass | probe 04, 05 |
| Cross-frame persisted replay | **pass** — resumed-frame rows restored, replayed grid checksum == persisted target checksum | `tests/unit/cli-replay-grid.test.ts` |
| Agent-facing replay path | **`verify_grid_replay`** (read-only) + observation pointer | probe 01 re-run; frames test |

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [01-orientation.md](01-orientation.md)
- [02-snapshot.md](02-snapshot.md)
- [03-in-memory-round-trip.md](03-in-memory-round-trip.md)
- [04-delta-encoding.md](04-delta-encoding.md)
- [05-sqlite-commit.md](05-sqlite-commit.md)
- [06-persisted-read.md](06-persisted-read.md)
- [07-replay.md](07-replay.md)
- [08-evidence-settlement.md](08-evidence-settlement.md)

## Method

- Read `README.md` and the non-test `lat.md` docs only (no `plans/`, no `deferred/`, no `lat.md/tests/**`, no `lat.md/.cache/**`).
- Traced every helper named by the prompt to its live callers with `rg` (recorded in `verification.md`).
- Ran five short fixed-seed (`--seed 1`) probes under `probes/` with Bun 1.5.0; all use the public dispatcher and a real `createManagedRun` SQLite store.
- Evidence classes: `runtime-probed` for probe results, `source-verified` for caller chains, `year-scale-reference` for committed full-year artifacts.
