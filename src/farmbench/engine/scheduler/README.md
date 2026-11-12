# Work Scheduler

| File                               | Implemented feature                                                                                   |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------- |
| [capacity.ts](./capacity.ts)       | Estimates phase capacity from daylight, field geometry, crews, and machinery.                         |
| [carry-over.ts](./carry-over.ts)   | Holds paused-order machines, releases operators nightly, re-validates, and auto-cancels stale pauses. |
| [index.ts](./index.ts)             | Coordinates due work, capacity reservations, and execution updates.                                   |
| [work-orders.ts](./work-orders.ts) | Defines work-order data and its planning, progress, pause, completion, and cancellation rules.        |
| [zone-commit.ts](./zone-commit.ts) | Commits per-zone completion idempotently with multiplicative tillage effects.                         |

The scheduler connects agent-submitted work with physical resource limits and deterministic tick execution. It does not itself implement every planned queue policy or all role/certification matching.

## Queue policy (09 §2)

Eligible queued orders dispatch by (a) agent `priority` (default 0), then (b)
creation tick (oldest first), then (c) order id. Equal-priority rotation uses
the longest-waiting order first so work cannot starve behind newer orders.

## Pause / carry-over (09 §2, realism/03)

- `paused_weather` / `paused_zone_blocked` (wet spot): machine stays bound,
  operator is released, done coverage is kept. Both auto-resume when the
  field is trafficable again.
- `paused_operator` (agent pause): keeps both bindings, never auto-resumes.
- Nightly: operators are released from every paused order; machine holds
  expire after 5 days (`stale`); 21+ days paused auto-cancels on re-validation.
- Progress invariant: `progressPct = doneAcres / orderAcres × 100`, derived
  from coverage truth (`doneRuns` intervals + `doneAcres`), never set
  directly. `remainingDistanceKm` is derived from uncovered work.

## Zone commits (realism/03, Agent C)

Multi-zone orders advance zone-by-zone in plan order. Each zone completion is
committed idempotently (`committedZones` bit; re-commit is a no-op) and emits
`ZONE_COMPLETE` alongside the terminal `WORK_ORDER_COMPLETE`. C-owned
tillage/residue ops (till/mulch/roll/weed/stone_pick/bale_straw) apply
per-zone field effects that compose multiplicatively to the legacy
whole-field result; plant/fertilize/spray/harvest record coverage truth only
and leave agronomic commits to Agents D/E. Partial orders therefore have real
partial effects without double-apply on resume.

**Plan fit:** M4 in [Plan 18](../../../../plans/18-programming-todo-plan.md), scheduler contracts in [Plan 17 §§4.3–4.5](../../../../plans/17-implementation-spec.md), and tick timing in [Plan 24 §2.2](../../../../plans/24-canonical-spec.md). Plan 18 records complete acceptance for core work-order transitions and canonical system ordering, with other queue behaviors still tracked separately.
