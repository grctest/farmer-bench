# Field-delta-codec farmer — agent-readiness audit

Lens: the live `GridChunkDelta` replay codec is what persistence uses, not the bench
snapshot-delta codec. Persona: an AI agent taking mid-season snapshots, stopping and replaying
from the persisted record at a fixed seed (no live model provider).

**Verdict: READY-WITH-GAPS.** Persistence writes `grid-chunk-delta-v1` records built on the shared
`encodeDelta`, and the CLI replay decodes them with explicit chunk geometry. But the persisted
codec round-trip has no committed test, and the session-resume restore applies only base rasters,
not the persisted deltas.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Snapshot ids, layers, dirty chunks, checksums. |
| 2 | Dirty chunks | [02-dirty-chunks.md](02-dirty-chunks.md) | Live dirty bits; diff helper is bench-only. |
| 3 | Field delta encode | [03-field-delta-encode.md](03-field-delta-encode.md) | Sorted chunks, explicit `chunkLens`. |
| 4 | Field delta decode | [04-field-delta-decode.md](04-field-delta-decode.md) | Exact Float32 overlay on a copy. |
| 5 | Persistence call | [05-persistence-call.md](05-persistence-call.md) | `persistGridSnapshots` writes the field delta. |
| 6 | Bench codec check | [06-bench-codec-check.md](06-bench-codec-check.md) | `grid-delta-v1` wrapper is bench/test-only. |
| 7 | Replay | [07-replay.md](07-replay.md) | CLI applies deltas; session resume does not. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | No persisted-codec round-trip test. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
