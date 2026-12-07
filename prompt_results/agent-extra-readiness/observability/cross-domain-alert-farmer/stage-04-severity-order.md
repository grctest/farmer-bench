# Stage 4 — Severity order

Confirm critical alerts are not pushed below lower-severity alerts by the merge or a later sort.

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `alertPriority` (observe-alerts.ts:3518) |
| Reachable | Pass | used by the merge sort (observe.ts:3518) |
| Executed | Not re-probed | — |
| Effective | Pass for high/medium/low | high=0, medium=1, low=2 |
| Observable/recoverable | Pass | order is stable (byId tie-break) |
| Settled/durable | n/a | read-only |
| Repeatable/economical | Pass | deterministic |

- No later sort reverses the order; the prompt re-sorts with the same comparator (prompt.ts:280-283).
- Caveat: literal `critical` maps to priority 3 (F06-2), latent today.
- Source symbol: `src/farmbench/engine/observe-alerts.ts#alertPriority`.
- Evidence class: source-verified.
