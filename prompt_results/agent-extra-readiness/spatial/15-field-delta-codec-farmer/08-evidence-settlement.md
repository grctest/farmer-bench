# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year prove the persisted codec round-trips, or was only the other codec tested?

## What works

- **source-verified** the persisted path is exercised in principle every phase (commit writes the deltas), and the replay CLI decodes them with checksum verification.
- **source-verified** the shared low-level `encodeDelta`/`decodeDelta` is used by both codecs, so a codec-level test does cover the byte format.

## Gaps

- No committed test covers the persisted `grid-chunk-delta-v1` round trip (encode → SQLite → read → decode); only the bench `grid-delta-v1` codec and dirty-chunk diff are tested. So the exact suspicion - replay uses one codec while tests exercise the other - is confirmed for the wrapper/record layer.
- The newest-snapshot-only read can lose grid rows (grid-snapshot-replay audit F1).

## Fix

- Add the persisted round-trip test (stage 6) and fix the latest-snapshot query.
