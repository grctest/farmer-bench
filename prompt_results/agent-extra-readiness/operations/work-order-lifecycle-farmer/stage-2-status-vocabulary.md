# Stage 2: Status vocabulary

Is `WORK_ORDER_STATUSES` the complete set the runtime actually uses?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | Re-exported by `public/engine.ts`, `public/engine-operations.ts` |
| Reachable | Yes | Invariant and tool modules import it |
| Executed | Yes | Invariant check on every validated state |
| Effective | Yes | Unknown status rejected |
| Observable | Yes | Order status in views |
| Settled | Yes | Persisted in state |
| Repeatable | Yes | Frozen tuple |

## Trace

- Definition: `WORK_ORDER_STATUSES` = proposed, reserved, queued, active, paused_weather,
  paused_operator, paused_zone_blocked, complete, cancelled, failed
  (`src/farmbench/engine/scheduler/work-orders.ts:124-135`).
- Authoritative consumers: state invariants
  (`src/farmbench/engine/state/invariants.ts:829-833`) and public barrels
  (`src/farmbench/public/engine.ts:883-884`, `public/engine-operations.ts:202-203`).
- Transition table keys are exactly this union
  (`work-orders.ts:548-567`, `Readonly<Record<WorkOrderStatus,...>>`), so adding a status
  without a table row is a compile error.
- Duplicate terminal subsets: `phase-advance.ts:32-36`, `observe-views.ts:31`,
  `work-orders.ts:1516-1520` and the inline checks in `zone-observation.ts:95-102` (F03-2).
- Source symbol: `WORK_ORDER_STATUSES` (`work-orders.ts:124`).
- Evidence class: source-verified.

## Verdict

Functional. The tuple is the type-level authority; only terminal-set duplication is a minor
drift risk.
