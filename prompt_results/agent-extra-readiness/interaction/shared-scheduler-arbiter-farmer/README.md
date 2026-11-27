# Shared-scheduler arbiter farmer — readiness audit index

Scope: one narrow systems lens — **are multi-enterprise work orders prioritized without starvation?** The audit adopts a full-season `--seed 1` farmer persona, reads the design docs, traces the live caller chain from observation through plan intake, comparator, preemption, selection, dispatch, and settlement, and runs fixed-seed dispatcher/engine probes. It deliberately queues a high-priority and a low-priority order to see whether the low-priority one ever runs. Farmer home life, succession, nutrient math, market pricing, and unrelated tech trees are out of scope.

## Probe setup

All observed results below were produced by actually running the repository through its public tool surface (`createRun` → `createSession` → `invokeTool`) plus direct engine calls for comparator-level checks. `bun` was invoked as `export PATH="/workspace/.tools:$PATH"` and each probe used `FARMBENCH_DATA_DIR=/tmp/opencode/probe-interaction-02`. No value in this folder is hand-authored; probe JSON lives under `/tmp/opencode/probe-interaction-02/`. Other processes were concurrently creating sibling audit folders; the live `src/` tree parsed cleanly for every probe below, so no mirror was needed.

Probes actually executed (all `--seed 1`):

| Probe | Command | Observed |
|---|---|---|
| Env smoke | `bun run farmbench smoke --seed 1` | 4 phases advanced, `smoke_completed` |
| Orientation/plan/observation | `bun /tmp/opencode/probe-interaction-02/probe-live.ts` (createRun → createSession → invokeTool) | all 8 named tools registered; `record_farm_plan` stored 1 plan, created 0 work orders; observation row shows `priority:7`, `enterpriseId:"F-001"` |
| Comparator/selection/preemption (pure) | `bun /tmp/opencode/probe-interaction-02/probe-units.ts` | priority order `[9,5,1]`; same-tier round-robin `A1,B1,C1,A2,B2,C2`; preemption pauses `LOWACTIVE` `paused_operator`/`stale:true`; strict tier picks only HIGH before LOW |
| Live dispatch/settlement | same `probe-live.ts`, 30 days via `advance_one_day` | WO-001 (prio 9) completed; ledger postings 4→59; notices 0→108; `WORK_ORDER_COMPLETE` notice "WO-001 complete"; final hash `b13c11c1…` |
| Engine arbitration | `bun /tmp/opencode/probe-interaction-02/probe-arbitration.ts` (`runScheduler` with synthetic queued orders) | HIGH (prio 9) dispatched while LOW (prio 0, older) stayed queued; with finite high work, LOW ran on tick 3 and completed tick 4 |
| Preemption stranding | `bun /tmp/opencode/probe-interaction-02/probe-preempt-strand.ts` | preempted order stayed `paused_operator` for 15/15 ticks; `resume_work_order`→`false/WORK_ORDER_PAUSED`; `activate_work_order`→`false/VALIDATION_ERROR` |
| Fixed-seed no-op year | `bun run farmbench run --seed 1` | 1460 steps, `navCents: 20052656`, `finalHash: 5be0f980…` |
| Fixed-seed scripted year | `bun run farmbench run --seed 1 --driver scripted_farm_year` | exit 1, `Canonical JSON does not allow values of type undefined` (adjacent finding) |

## Stage documents

1. [Orientation](01-orientation.md) — what the agent can see about queued orders, priorities, and enterprise ownership before dispatch.
2. [Plan intake](02-plan-intake.md) — whether a whole-farm plan converts enterprise intentions into real queued orders.
3. [Priority sort](03-priority-sort.md) — `sortWorkOrders` comparator, live caller, and tie-break fairness.
4. [Preemption](04-preemption.md) — `preemptForHigherPriority` reachability and what happens to the displaced order.
5. [Selection](05-selection.md) — `selectNextQueuedOrder` comparator agreement and enterprise/aging awareness.
6. [Dispatch loop](06-dispatch-loop.md) — `runScheduler` wiring of sort/preempt/select and real settlement.
7. [Starvation check](07-starvation-check.md) — whether low-priority / late orders ever run under strict priority.
8. [Evidence and settlement](08-evidence-and-settlement.md) — 365-day observable evidence that each enterprise's orders make progress.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **High** — work-order creation ignores agent-supplied `enterpriseId`/`priority`/`dueDay`; enterprise id defaults to field id and due dates are unsettable, so multi-enterprise arbitration and overdue anti-starvation are unreachable from the tool surface.
2. **High** — preemption strands the displaced lower-priority order in `paused_operator` with a null machine and no working resume path (15/15 probe ticks stuck).
3. **High** — `record_farm_plan` records `acreageByEnterprise` but never queues a single work order; the whole-farm plan and the shared queue are disconnected.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md` (excluded `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`). Primary anchors: `lat.md/scheduler.md#Scheduling loop`, `lat.md/scheduler.md#Carry-over and resume`, `lat.md/scheduler.md#Work orders`, `lat.md/runner-scripts.md#Whole-farm planning and budgeting`, `lat.md/state-model.md#Active domains`, `lat.md/tools.md#Observations`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/simulation#Tick ordering`, `lat.md/architecture#Run lifecycle`.
