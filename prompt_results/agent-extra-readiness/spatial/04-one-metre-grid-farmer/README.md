# One-metre-grid farmer — agent-readiness audit

Lens: a 1 m grid allocates rasters, ticks 1460 times and degrades visibly past the mask cap.
Persona: an AI agent running a 1 m realism grid through a full season on a fixed seed (no live
model provider).

**Verdict: READY-WITH-GAPS.** 1 m rasters are allocated on the live tick, addressed stably and advanced every phase (1460/year), and the mask-cap fallback is logged and surfaced. But zones map to grid rows in the grid world and to columns in coverage rasterization, so zone truth and zone coverage disagree about which cells belong to a zone.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Grid status tool exposes `cellM`, checksums, LOD. |
| 2 | Geometry | [02-geometry.md](02-geometry.md) | `ceil` rows/cols, 64-cell chunks. |
| 3 | Allocation | [03-allocation.md](03-allocation.md) | `allocFieldGrid` called by the live tick and restore. |
| 4 | Deterministic addressing | [04-deterministic-addressing.md](04-deterministic-addressing.md) | Chunk-local offset salted per draw. |
| 5 | Tick cadence | [05-tick-cadence.md](05-tick-cadence.md) | Agronomy tick applies the grid each phase. |
| 6 | Coverage cap | [06-coverage-cap.md](06-coverage-cap.md) | > 100000 cells → permille bands with note. |
| 7 | Visible degradation | [07-visible-degradation.md](07-visible-degradation.md) | `maskDetail` / note / LOD warning. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Zone row/column mismatch (gap). |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
