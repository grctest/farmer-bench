# LOD-delta farmer — agent-readiness audit

Lens: LOD coarsening is bounded, warned and keeps dirty-chunk deltas replayable. Persona: an AI
agent sizing a grid past the memory cap and replaying dirty-chunk deltas at a fixed seed (no
live model provider).

**Verdict: READY-WITH-GAPS.** The ladder is downgrade-only and always warns, the warning reaches
the observation as a deduped notice, and the chunk-delta codec round-trips in the persisted path.
But a mid-run LOD change re-allocates the field and discards accumulated rasters (the resampler
has no caller), and `computeDirtyChunks` is test-only.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | `cellM` and LOD warning are observable. |
| 2 | Memory estimate | [02-memory-estimate.md](02-memory-estimate.md) | `cells × layers × 4` MB, bounded inputs. |
| 3 | Bounded coarsening | [03-bounded-coarsening.md](03-bounded-coarsening.md) | 1→5→10 only, degraded always warns. |
| 4 | Warning reach | [04-warning-reach.md](04-warning-reach.md) | Stored on entry, emitted as a stable notice. |
| 5 | Dirty chunks | [05-dirty-chunks.md](05-dirty-chunks.md) | Sorted exact Float32 comparison; no live caller. |
| 6 | Delta determinism | [06-delta-determinism.md](06-delta-determinism.md) | Base64 + FNV checksum, chunkLens authoritative. |
| 7 | Round-trip | [07-round-trip.md](07-round-trip.md) | Decode overlays a copy, exact Float32 values. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Warning live; re-allocation data loss (gap). |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
