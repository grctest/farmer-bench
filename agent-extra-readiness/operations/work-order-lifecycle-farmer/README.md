# Work-order-lifecycle farmer — readiness audit index

Scope: one narrow systems lens — **are status transitions legal, and can terminal orders be rebound?** The audit adopts a full-season tool-calling farmer persona on `--seed 1`, walks the eight stages of the work-order operational loop, and distinguishes clean domain errors from escaping harness faults. It does not audit broad profitability, nutrient/market tech trees, home life, or succession.

## Probe setup

All observed results below were produced by actually running the repository through its public tool surface with `bun` (project declares Bun ≥ 1.3.14). The default `bun` in PATH is broken; every command was prefixed with `export PATH="/workspace/.tools:$PATH"`. All probes used the unique data dir `FARMBENCH_DATA_DIR=/tmp/opencode/probe-operations-03`. No live model provider was invoked. Because other processes may concurrently edit `src/`, probe scripts live outside the tree and import live sources by absolute path; no `src/`, `tests/`, or `lat.md/` file was modified. No probe failed to parse from a transient edit, so no mirror was needed.

Probes actually executed (artifacts in `/tmp/opencode/probe-operations-03/`):

| Probe | Command / script | Observed |
|---|---|---|
| Environment check | `bun run farmbench smoke --seed 1` | `smoke_completed`; 4 phases; node_modules OK |
| Orientation / vocab | `probe1-orientation.ts` (`createRun({seed:'1'})` → `get_work_orders`, `get_observation`, `buildObservation`, registry/schema scan) | 10 statuses, 22 operations; all 10 lifecycle tools registered + morning-available; fresh observation has `workOrders`, `workOrderCount`, `workOrderIds`, but `workOrders=[]` |
| Legal/illegal loop | `probe2-lifecycle.ts` (create→activate→pause→resume; double-cancel; pause proposed; bad operation) | legal edges OK; `cancel` on `cancelled` → `HARNESS_ERROR` `harness:true`; `pause` on `proposed` → `HARNESS_ERROR`; `activate` on cancelled → clean code; `operation:'irrigate'` → `VALIDATION_ERROR` |
| Terminal / settlement | `probe3-terminal.ts` (engine-built complete order injected; activate/pause/cancel/reorder; idempotence) | `completeWorkOrder` idempotent (`sameRef:true`); `pause`/`cancel` on `complete` → `HARNESS_ERROR`; `activate` on `complete` → clean `VALIDATION_ERROR`; `reorder` on `complete` → OK, priority 0→99 |
| Full-year evidence | `probe4-year.ts` (create→activate 40ac till; 1460 `end_phase`/`end_day` ticks) | 1460 ticks, no harness errors; order paused `paused_operator` "machine refuel — tank dry" at 86.4% (tick 1), cancelled at tick 88; final observation `workOrders=[]` (terminal filtered) |
| Completion reachability | `probe4b-complete.ts` (5ac / 40ac, two machines, 40 ticks) | 5ac completes at tick 1; 40ac row-crop tractor pauses on breakdown then auto-resumes and completes at tick 10; 40ac utility tractor stays refuel-paused |
| Refuel-cause detail | inline `bun -e` single-tick probe | `pausedReason: "machine refuel — tank dry"`, status `paused_operator`, progress 86.4% |
| Operation vocabulary | `probe1` + inline `start_work_order` sweep | `'irrigate'` rejected; `unload_grain`, `construct`, `mulch`, `stone_pick` accepted; `unload_grain` has no engine consumer |
| CLI no-op year | `bun run farmbench run --seed 1` | 1460 steps, `finalHash 8a648f99…`, `navCents 19359296` (no work orders created) |
| CLI scripted year | `bun run farmbench run --driver scripted_farm_year --seed 1` | 1460 ticks, `finalHash b5ec822f…`, harvested/sold crop lots, egg revenue — no work-order status in output |

## Stage documents

1. [Orientation](01-orientation.md) — what the agent sees about an order's status and available operations before acting.
2. [Status vocabulary](02-status-vocabulary.md) — is `WORK_ORDER_STATUSES` the complete runtime set?
3. [Operation vocabulary](03-operation-vocabulary.md) — is `WORK_ORDER_OPERATIONS` the complete accepted set?
4. [Legal transitions](04-legal-transitions.md) — does each operation move an order along a permitted edge?
5. [Illegal transitions](05-illegal-transitions.md) — are off-list edges refused as domain errors, not crashes?
6. [Terminal rebinding](06-terminal-rebinding.md) — can a done/cancelled order be rebound to a new field or operation?
7. [Completion](07-completion.md) — does `completeWorkOrder` settle once and fix the order as terminal?
8. [Evidence and settlement](08-evidence-and-settlement.md) — does a fixed-seed 365-day year produce observable lifecycle evidence?

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **High** — `cancel_work_order` / `pause_work_order` let `assertTransition`'s `TypeError` escape to the dispatcher, which classifies it `HARNESS_ERROR` (`harness:true`) and records a harness fault; seed-1 probes reproduce it.
2. **High** — a dry fuel tank pauses an order as `paused_operator` ("machine refuel — tank dry"), which is never auto-resumed, so a 40-acre order dies at 86% and is cancelled by tick 88.
3. **Medium** — `reorder_work_order` mutates terminal orders (priority 0→99 on a `complete` order in a seed-1 probe), and settlement failure rewrites `complete` → `failed` by direct spread, bypassing the state machine.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md` (excluded `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`). Primary anchors: `lat.md/scheduler.md#Work orders`, `lat.md/scheduler.md#Scheduling loop`, `lat.md/scheduler.md#Carry-over and resume`, `lat.md/simulation.md#Phase clock`, `lat.md/error-model.md#Error taxonomy`, `lat.md/error-model.md#Tool result codes`, `lat.md/error-model.md#Harness faults`, `lat.md/tools.md#Observations`, `lat.md/tool-domains.md#Work-order tools`, `lat.md/invariants.md#Invariant hub`, `lat.md/testing-readiness.md#Guard coverage`, `lat.md/agent-readiness.md#Strictly crops-only farmer`.
