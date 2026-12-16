# Grid-snapshot-replay farmer — agent-readiness audit

Lens: grid snapshots round-trip through a real SQLite commit and replay. Persona: an AI agent
taking a mid-season grid snapshot, letting the run commit it, and replaying from the persisted
record at a fixed seed (no live model provider).

**Verdict: READY-WITH-GAPS.** The commit path really writes grid rows (session commit →
`commitPhase` → `persistGridSnapshots`) with hashed canonical JSON, and the replay CLI restores rasters and verifies checksums. Replay is operator-only: no agent tool can restore persisted rasters, and `readLatestGridSnapshots` only sees rows attached to the newest snapshot.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Grid status shows snapshot ids/dirty chunks; no restore tool. |
| 2 | Snapshot | [02-snapshot.md](02-snapshot.md) | Checksummed record from live entries. |
| 3 | In-memory round-trip | [03-in-memory-round-trip.md](03-in-memory-round-trip.md) | Restore validates checksum, rebuilds arrays. |
| 4 | Delta encoding | [04-delta-encoding.md](04-delta-encoding.md) | Sorted chunks, deterministic payload. |
| 5 | SQLite commit | [05-sqlite-commit.md](05-sqlite-commit.md) | Live `commitSessionPhase` passes grid records. |
| 6 | Persisted read | [06-persisted-read.md](06-persisted-read.md) | Newest snapshot only, hash verified, ordered. |
| 7 | Replay | [07-replay.md](07-replay.md) | CLI resume restores rasters and checksum. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Persisted replay is CLI-only, not dispatchable. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
