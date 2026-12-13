# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence that persisted replay holds, or was only the in-memory round-trip verified?

## What the source provides

- Every phase commit writes grid rows bound to the snapshot id (stage 5).
- Reads verify the stored SHA-256 per record (stage 6).
- Replay restores base rasters plus dirty-chunk deltas and re-verifies checksumV2 over the overlaid layers (`restoreGridSnapshotsForReplay`, stage 7).
- `get_grid_status` exposes the persisted snapshot id, dirty chunks and live checksum for operator comparison.
- `gridLiveChecksum` hashes live bytes (not the cached nightly checksum), so a dropped write or divergent close changes it immediately (`grid-tick.ts#gridLiveChecksum`).

## What evidence is missing

- No automated assertion that a replayed run's final `stateHash` equals the uninterrupted run's. The replay command prints a checksum; nothing compares it to a recorded baseline.
- No committed artifact in this folder records a replay result (and none could be produced under this audit's no-runtime rule).
- An empty grid row set is silently treated as "no grid" (stage 6), so a lost snapshot would not surface as an error.

## Assessment

Persisted replay is implemented, hash-checked and operator-visible, but not self-verifying. Evidence for "replay holds" is a checksum the operator can compare, not a verdict the harness enforces. Runtime behavior was **not re-probed**.
