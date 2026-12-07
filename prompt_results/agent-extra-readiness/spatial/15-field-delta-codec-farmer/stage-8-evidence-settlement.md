# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year prove the persisted codec round-trips, or was only the other codec tested?

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | persisted `grid_snapshot` records + replay |
| Registration/availability | per phase commit |
| Handler | `persistGridSnapshots` / `restoreGridSnapshotsForReplay` |
| Engine mutation | none (evidence) |
| Scheduler/Night caller | between phases |
| Persisted state/invariants | `checksumV2` validated after delta overlay |
| Observation/alert | `resumedMatches`, `deltaStats`, `verifiedChecksums` |
| Ledger/NAV | final state hash comparison |
| Source symbol | `grid-snapshots.ts#assertRestoredGridChecksum` (line 163), `#gridSnapshotDeltaStats` (line 210) |
| Evidence class | committed-artifact; runtime **not re-probed** |

## Trace

The persisted codec *is* the tested one: committed tests exercise `encodeFieldDelta`/`decodeFieldDelta`/`encodeRecordFieldDelta` and `restoreGridSnapshotsForReplay` (`tests/unit/engine/p1-spatial-realism.test.ts:220-237`, `:633`; `tests/unit/engine/grid-tick-wiring.test.ts:438-442`). `assertRestoredGridChecksum` recomputes `checksumV2` from the overlaid layers and rejects a mismatch (`grid-snapshots.ts:163-202`), and `gridSnapshotDeltaStats` reports layers/chunks/cells restored. A fixed-seed 365-day replay was not run here, so the year-long round-trip is backed by tests and code, not by fresh runtime evidence.

Result: **functional / tested**; year-long runtime not re-probed.
