# Coverage-run-cap-fallback farmer — agent-readiness audit

Lens: the logged permille fallback is triggered by the RLE run cap and cell cap, not by raster
resolution, and coverage invariants hold. Persona: an AI agent creating large coverage orders
and pushing the mask past both caps on a fixed-seed run through the public tool surface (no
live model provider).

**Verdict: READY-WITH-GAPS.** Both caps fall back to resolution-independent permille bands and
the invariants enforce ordering, non-overlap and the caps. But the single fallback note text
says "mask cap exceeded" even when the trigger is an unsupported resolution or a mask/acres
quantization disagreement, so the causes are conflated for the agent.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Cap state and coverage note are readable. |
| 2 | Order creation | [02-order-creation.md](02-order-creation.md) | Orders carry `cellM`, zones and bounded coverage. |
| 3 | Rasterization | [03-rasterization.md](03-rasterization.md) | Mask is rebuilt from total progress per advance. |
| 4 | Run-cap boundary | [04-run-cap-boundary.md](04-run-cap-boundary.md) | > 512 encoded runs logs the note. |
| 5 | Cell-cap boundary | [05-cell-cap-boundary.md](05-cell-cap-boundary.md) | Grid null past 100000 cells; advance logs reason. |
| 6 | Fallback text | [06-fallback-text.md](06-fallback-text.md) | One note text for three different causes. |
| 7 | Invariant check | [07-invariant-check.md](07-invariant-check.md) | Sorted, non-overlapping, capped runs. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Cell cap tested; run cap only simulated. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
