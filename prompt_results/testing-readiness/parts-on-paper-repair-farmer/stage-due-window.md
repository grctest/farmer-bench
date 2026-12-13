# Stage: due window

Design intent: the prompt asks that `dueWindowOpen` gates preventive work rather than allowing an anytime claim.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `defer_upkeep` tool and the public `dueWindowOpen` export. |
| Reachable | Yes | tool is registered. |
| Executed | **No** | `dueWindowOpen` is never called by an engine or tool handler. |
| Effective | **No** | no work claim is gated by the window. |
| Observable/recoverable | Yes | an item exposes `dueStartDay`/`dueEndDay`. |
| Settled/durable | N/A | read-only predicate. |
| Repeatable/economical | Partial | new items accept caller due days. |

## Per-stage trace

- **Predicate:** `dueWindowOpen(item, day)` returns `day >= item.dueStartDay && day <= item.dueEndDay` (`src/farmbench/engine/upkeep.ts:149-152`).
- **Callers:** only the public API barrels (`src/farmbench/public/engine.ts:466`, `src/farmbench/public/engine-finance.ts:259`). No engine or tool caller.
- **Live chore path:** `choreTargetError` accepts any known upkeep item id or field id without a window check (`src/farmbench/tools/registry/labor.ts:119-151`), and `applyChoreEffect` records the upkeep chore for that target (`:159-215`).
- **Tool day inputs:** `defer_upkeep` accepts caller due days for a new item (`src/farmbench/tools/registry/finance.ts`).
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** item fields only.
- **Ledger/NAV:** none.
- **Source symbol:** `src/farmbench/engine/upkeep.ts#dueWindowOpen`.
- **Evidence class:** source-verified.

## Notes

The prompt's "gate preventive work" is not implemented by any live caller. F-L1. The correct place to gate is the chore target check, not `defer_upkeep` (deferral is how overdue debt is recorded).
