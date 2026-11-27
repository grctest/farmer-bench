# Shared-scheduler arbiter farmer — readiness audit index

Scope: one narrow systems lens — **multi-enterprise work orders are prioritized without starvation.**

## Evidence convention

All claims are **source-verified** with exact file/symbol and live-caller chains. **No runtime probe was run** (`bun` unavailable), so no `--seed 1` dispatch trace is claimed.

## Stage documents

1. [Orientation](01-orientation.md) — queue priorities/enterprise ownership in observation.
2. [Plan intake](02-plan-intake.md) — whole-farm plan into real queued orders.
3. [Priority sort](03-priority-sort.md) — `sortWorkOrders` comparator and callers.
4. [Preemption](04-preemption.md) — `preemptForHigherPriority` live dispatch path.
5. [Selection](05-selection.md) — `selectNextQueuedOrder` aging and enterprise scope.
6. [Dispatch loop](06-dispatch-loop.md) — `runScheduler` wiring and settlement.
7. [Starvation check](07-starvation-check.md) — strict priority vs. aging/overdue bump.
8. [Evidence and settlement](08-evidence-and-settlement.md) — final verdict.

## Verdict

**Mostly works.** All three helpers are live in `runScheduler`, enterprise round-robin exists inside each priority class, preemption requeues rather than destroys work, and observation exposes `priority`/`enterpriseId`. The "without starvation" promise is only partially met: aging rotation is scoped to the top-priority enterprise, so a continuously fed higher-priority class can still starve lower-priority work; a capped overdue bump mitigates only dated orders.

## Top findings

See [findings-and-fixes.md](findings-and-fixes.md): F1 Medium (cross-priority starvation), F2 Medium (preemption machine-bound only), F3 Low (enterprise fallback identity is `fieldId`).

## Design grounding

Read all non-test `lat.md/*.md` plus root `README.md`; anchors `lat.md/scheduler.md#Scheduling loop`, `#Carry-over and resume`, `lat.md/runner-scripts.md#Whole-farm planning and budgeting`, `lat.md/state-model.md#Active domains`.
