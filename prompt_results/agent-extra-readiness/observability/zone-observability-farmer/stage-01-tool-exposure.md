# Stage 1 — Tool exposure

Are the paged zone/grid/herd read tools registered, routed and callable from a fixed-seed run?

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | paged zone/grid/herd tools in registry/observability.ts, registry/grid.ts, registry/observe.ts |
| Reachable | Pass | dispatcher routes read-only tools |
| Executed | Not re-probed | no probe authorized |
| Effective | Pass (source) | handlers call `paginate` on real rows |
| Observable/recoverable | Pass | `PageResult` rows/total/nextCursor/limit |
| Settled/durable | n/a | read-only |
| Repeatable/economical | Pass | bounded by 25/page |

- Examples: zone growing lines, lot NAV, herd heads, grid cells, animals (foundation.ts:703).
- Source symbol: `src/farmbench/tools/registry/observability.ts`, `src/farmbench/tools/registry/grid.ts`.
- Evidence class: source-verified.
