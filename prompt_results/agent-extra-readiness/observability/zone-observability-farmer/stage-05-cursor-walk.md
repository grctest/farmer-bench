# Stage 5 — Cursor walk

Page through a large set and confirm every cell appears exactly once, in a stable order.

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `paginate` returns `nextCursor` (zone-observability.ts:50-53) |
| Reachable | Pass | repeated tool calls with cursor |
| Executed | Not re-probed | no seeded walk authorized |
| Effective | Pass for a stable array | `nextCursor = safeCursor + sliced.length` |
| Observable/recoverable | Pass | `total` lets the agent detect completion |
| Settled/durable | n/a | read-only |
| Repeatable/economical | Pass | O(n) slices |

- For a fixed array, successive pages are disjoint and cover all rows (slice by offset).
- Caveat F08-3: if the array changes between calls (state advanced), a cursor can duplicate or skip rows; there is no snapshot token.
- Source symbol: `src/farmbench/engine/zone-observability.ts#paginate`.
- Evidence class: source-verified (math); runtime walk not probed.
