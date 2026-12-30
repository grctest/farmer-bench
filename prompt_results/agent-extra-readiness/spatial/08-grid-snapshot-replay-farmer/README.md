# Prompt: The grid-snapshot-replay farmer

Audit of `prompts/extra-prompts/spatial/08-grid-snapshot-replay-farmer.md` through one lens: **grid snapshots round-trip through a real SQLite commit and replay**. Re-derived from the current tree on 2026-12-29, fixed seed `1`.

## Verdict

**Partially ready — in-memory round-trips and newest-frame persisted restore work; cross-frame persisted replay is wired to the wrong grid record, `stateHash` cannot see grid divergence, and the agent has no snapshot/replay tool.**

- **Works:** `snapshotFieldGrid`/`restoreFieldGrid` reproduce all 18 rasters byte-identically and reject tampering; a real `end_phase` commits `grid_snapshot` rows in the same transaction as state, day log and transcript; `readLatestGridSnapshots` re-verifies the SHA-256 record hash; `restoreGridSnapshotsForReplay` reproduces the live grid checksum of the newest committed frame exactly.
- **Broken:** `replay --resume --until-day` and `replay --probe` attach the **newest** grid records to an **earlier** state snapshot, so re-simulated rasters diverge (`2cf6d3d8` vs live `c0730ab2`, probe 5) while the compared `stateHash` still matches, because grid rasters live outside `FarmState`. The replay equality check is blind to grid corruption.
- **Missing:** no dispatchable snapshot/replay tool; `buildObservation` never surfaces grid snapshot ids, checksums or a replay path.
- **Not covered:** no live 365-day dispatcher year was run (see `verification.md` and `08-evidence-settlement.md`); year-scale limits are documented there.

## Evidence summary

| Check | Result | Evidence |
|---|---|---|
| Orientation (tool surface sees snapshot id/checksum) | partial — `get_grid_status` yes, observation no | probe 01 |
| Snapshot record built from live grid | yes | probe 01, `snapshotFieldGrid` |
| In-memory round-trip + tamper rejection | pass | probe 02 |
| Delta encoding deterministic + sorted | pass; `encodeFieldDelta` has 0 prod callers | probe 03 |
| Real SQLite commit writes grid rows | pass (4 snapshots × 1 field after 3 phases) | probe 04 |
| Persisted read verifies hash and orders by field | pass | probe 04 |
| Persisted restore matches live at newest frame | pass | probe 04, 05 |
| Cross-frame persisted replay | **fails** — grid diverges, stateHash matches | probe 05 |
| Agent-facing replay path | none | probe 01, source |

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
