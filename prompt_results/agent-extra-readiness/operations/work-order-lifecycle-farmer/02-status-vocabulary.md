# Stage 2 — Status vocabulary

**Question:** is `WORK_ORDER_STATUSES` the complete set the runtime actually uses?

## What works (source-verified)

- `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_STATUSES` (work-orders.ts:125–136) is a closed 10-value tuple: `proposed`, `reserved`, `queued`, `active`, `paused_weather`, `paused_operator`, `paused_zone_blocked`, `complete`, `cancelled`, `failed`. `WorkOrderStatus` is derived from it (:139).
- `src/farmbench/engine/state/invariants.ts#assertWorkOrders` (invariants.ts:904–910) validates every persisted order's `status` against `WORK_ORDER_STATUSES` and its `operation` against `WORK_ORDER_OPERATIONS`; `assertStateInvariants` runs at night close and on snapshot reads (`lat.md/simulation.md`, `lat.md/invariants.md`). So an off-list status cannot survive a committed phase.
- The constants are re-exported through public barrels (`public/engine.ts:894`, `public/engine-operations.ts:203`), giving external callers one authoritative vocabulary.
- No extra work-order status literal outside the set was found: other status literals (`done`, `verified`, `refused`, etc. in `lat.md/scheduler.md:88`) belong to delegation tasks, not work orders.

## What is broken / missing

**Terminal membership is re-declared instead of derived from the owner.** The authoritative edge table `ALLOWED` (work-orders.ts:562–581) makes `complete`, `cancelled`, `failed` terminal (empty outgoing arrays), but the runtime copies that classification in at least 11 places across 9 files:

| File | Symbol / line | Form |
|---|---|---|
| `work-orders.ts:1605` | `TERMINAL_ORDER_STATUSES` | module-private Set |
| `observe-views.ts:35` | `TERMINAL_WORK_ORDER_STATUSES` | exported Set, used at :4821 |
| `runner/phase-advance.ts:32` | `TERMINAL_WORK_ORDER_STATUSES` | module-private Set, used at :102 |
| `agronomy-field-weather.ts:171` | inline `['complete','cancelled','failed']` | literal |
| `animal-enterprises.ts:354` | inline array | literal |
| `tools/registry/infrastructure.ts:1094` | inline array | literal |
| `tools/registry-work-order-harvest.ts:372,765` | inline arrays (2) | literal |
| `tools/registry-work-order-planting.ts:937,1990` | inline arrays (2) | literal |
| `tools/work-order-planning.ts:315` | inline array | literal |

`carry-over.ts#isPaused` (:318–323) similarly re-enumerates the three paused statuses instead of deriving them. Adding a terminal status to the owner would silently leave these consumers stale — e.g. a new `verified` terminal would keep appearing in the main observation and keep being counted as "unfinished" in nightly advancement.

## How to fix

- Export `isTerminalWorkOrderStatus(status): boolean` from `work-orders.ts`, derived from `ALLOWED[status].length === 0`, and `isPausedWorkOrderStatus(status)` derived from the `paused_` family in `WORK_ORDER_STATUSES`.
- Replace every Set and inline array above with those helpers; delete the local declarations (keep `observe-views.ts` re-export only as a deprecated alias if downstream imports need a transition window).
- Add a source check that fails if any `src/farmbench/**` file outside `work-orders.ts` declares a literal containing all three of `complete`, `cancelled`, `failed`.

**Evidence:** source-verified (work-orders.ts:125/562/1605, invariants.ts:906, and the file/line table above). No runtime probe.
