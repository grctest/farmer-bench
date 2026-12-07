# Stage: due window

Design intent: `dueWindowOpen` gates preventive work rather than allowing an anytime claim.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `defer_upkeep` and public `dueWindowOpen` export. |
| Reachable | Yes | tool is registered. |
| Executed | Partial | `dueWindowOpen` is never called by a handler. |
| Effective | **No** | no work claim is gated by the_window. |
| Observable/recoverable | Yes | item exposes `dueStartDay`/`dueEndDay`. |
| Settled/durable | N/A | read-only predicate. |
| Repeatable/economical | Partial | new items accept caller due days. |

## Per-stage trace

- **Tool/schema:** `defer_upkeep` accepts `dueStartDay`/`dueEndDay` for a new item (`src/farmbench/tools/registry/finance.ts:748-751`).
- **Engine mutation:** `dueWindowOpen` returns `day >= start && day <= end` (`src/farmbench/engine/upkeep.ts:149-152`).
- **Callers:** only `src/farmbench/public/engine.ts:464` and `src/farmbench/public/engine-finance.ts:259` (API surface). No engine or tool caller.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** item fields only.
- **Observation/alert:** none for window state.
- **Ledger/NAV:** none.
- **Source symbol:** `src/farmbench/engine/upkeep.ts#dueWindowOpen`.
- **Evidence class:** source-verified.

## Notes

The prompt's "gate preventive work" is not implemented by any live caller. F-L1.
