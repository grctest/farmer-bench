# Grid-snapshot-replay farmer audit

Lens: grid snapshots round-trip through a real SQLite commit and replay.

**Verdict: PARTIAL** (0 High, 2 Medium, 2 Low)

The persisted chain is live in source: `commitSessionPhase` passes a grid-snapshot callback to `runStore.commitPhase`, `snapshot-storage` writes the rows, `readLatestGridSnapshots` verifies their hashes, and the replay CLI restores them into a fresh world. What is missing is an agent-dispatchable replay path and a loud failure when no grid rows exist; runtime replay fidelity was **not re-probed** in this audit.

Evidence policy: source-only audit. No dispatcher probe, app run, full test suite or live model provider, per `_rerun/RULES.md`.

## Documents

| File | Stage |
| --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation: snapshot ids, checksums, replay path |
| [stage-2-snapshot.md](stage-2-snapshot.md) | `snapshotFieldGrid` |
| [stage-3-in-memory-round-trip.md](stage-3-in-memory-round-trip.md) | `restoreFieldGrid` and tamper rejection |
| [stage-4-delta-encoding.md](stage-4-delta-encoding.md) | `encodeFieldDelta` determinism |
| [stage-5-sqlite-commit.md](stage-5-sqlite-commit.md) | Live caller of `persistGridSnapshots` |
| [stage-6-persisted-read.md](stage-6-persisted-read.md) | `readLatestGridSnapshots` |
| [stage-7-replay.md](stage-7-replay.md) | Stop and replay from the persisted record |
| [stage-8-evidence-and-settlement.md](stage-8-evidence-and-settlement.md) | Fixed-seed evidence |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and fixes |
| [verification.md](verification.md) | Method and coverage limits |

## Core reading

- `lat.md/spatial-realism.md#Grid snapshots`
- `lat.md/persistence-formats.md#Grid snapshots`, `#Snapshot storage module`
- `lat.md/architecture.md#Run lifecycle`
- `lat.md/simulation.md`
- `src/farmbench/engine/spatial/grid-tick.ts`, `src/farmbench/engine/spatial/io.ts`
- `src/farmbench/persistence/grid-snapshots.ts`, `src/farmbench/runner/session-commit.ts`, `src/farmbench/cli/commands/replay.ts`
