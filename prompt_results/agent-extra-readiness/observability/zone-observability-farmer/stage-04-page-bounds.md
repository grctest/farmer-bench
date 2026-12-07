# Stage 4 — Page bounds

Confirm `OBS_PAGE_MAX` caps page size and `paginate` validates limit and cursor.

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `OBS_PAGE_MAX = 25` (zone-observability.ts:16) |
| Reachable | Pass | tool handlers |
| Executed | Not re-probed | — |
| Effective | Pass (with caveat) | `pagingError` rejects >25; `paginate` clamps silently (F08-2) |
| Observable/recoverable | Pass | `limit` echoed in `PageResult` |
| Settled/durable | n/a | read-only |
| Repeatable/economical | Pass | bounded payload |

- `pagingError`: cursor must be a safe integer ≥0; limit a safe integer >0; `limit > OBS_PAGE_MAX` → `BATCH_TOO_LARGE` (zone-observability.ts:63-80).
- `paginate`: clamps to `OBS_PAGE_MAX` (44-48).
- Source symbol: `src/farmbench/engine/zone-observability.ts#pagingError`, `#paginate`.
- Evidence class: source-verified.
