# Stage 4: Deterministic addressing

Check `cellRngIndex`: are per-cell draws stable across chunk layouts and layer uses?

Verdict: **Functional (source-verified).**

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `cellRngIndex` (`grid.ts:158`). |
| Reachable | Yes | `seedSoils` (`layers.ts:151`), `cellDelta` (`weather-field.ts:227`). |
| Executed | Yes | Every seeded draw. |
| Effective | Yes | Address is `cellOffsetInChunk * 256 + salt` (`grid.ts:166`). |
| Observable/recoverable | n/a | Internal. |
| Settled/durable | Yes | Deterministic by construction. |
| Repeatable/economical | Yes | Pure. |

## Per-stage trace

- Tool/schema: none.
- Registration/availability: exported helper.
- Handler: `cellOffsetInChunk` uses `(row % 64)*64 + (col % 64)` (`grid.ts:132-143`).
- Engine mutation: none.
- Scheduler/Night caller: seed and weather draws.
- Persisted state/invariants: chunk phase `grid/<fieldId>/chunk/<chunkId>` (`grid.ts:146-151`).
- Observation/alert: none.
- Ledger/NAV: none.
- Source symbol: `spatial/grid.ts#cellRngIndex`.
- Evidence class: source-verified.

The salt separates layer uses (0 for soil draw base, 10 for weather, 40-45 for swath/drift) so two purposes never share a counter address. Because the index is chunk-local and the phase embeds the chunk id, sharding cannot reorder the stream.
