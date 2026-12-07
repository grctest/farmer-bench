# Stage 4: Legal transitions

Does each documented operation move an order along a permitted edge?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | Activation/resume/cancel tools |
| Reachable | Yes | Registry dispatch |
| Executed | Yes | `assertTransition` on each write |
| Effective | Yes | Status updated only on allowed edge |
| Observable | Yes | `workOrderStatus` in activation view |
| Settled | Yes | Persisted |
| Repeatable | Yes | Deterministic |

## Trace

- Transition table `ALLOWED` (`src/farmbench/engine/scheduler/work-orders.ts:548-567`):
  - proposed → reserved | queued | cancelled
  - reserved → active | queued | cancelled
  - queued → reserved | active | cancelled
  - active → queued | paused_weather | paused_operator | paused_zone_blocked | complete |
    cancelled | failed
  - paused_* → active | cancelled | failed
  - complete | cancelled | failed → (none)
- Enforced at each status write: `assertTransition` calls at `work-orders.ts:713` (reserved),
  `737` (active), `764` (queued), `793` (generic status), `838` (cancelled), `853` (failed),
  `1442` (complete).
- Source symbol: `ALLOWED` (`work-orders.ts:548`), `assertTransition` (`work-orders.ts:1717`).
- Evidence class: source-verified.

## Verdict

Functional. Every legal edge in the documented lifecycle is represented, and no write bypasses
the table.
