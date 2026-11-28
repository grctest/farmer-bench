# Shared-scheduler arbiter — readiness audit index

Scope: **multi-enterprise work orders are prioritized without starvation**, through public tools in a fixed-seed `--seed 1` season.

## Evidence convention (re-audit 2026-11-28)

- **[source-verified]** — direct read of current `src/`, live-caller chain named.
- **[runtime-probed]** — none; constructing full `WorkOrderState` values outside the dispatcher would not prove live dispatch.
- **[committed-artifact]** — not needed; no finding in this folder was closed by a recent commit.
- No full 365-day dispatcher run (`bun` unavailable); no dispatch transcript claimed.

## Stage documents

1. [Orientation](01-orientation.md) — queue/priority/enterprise visibility.
2. [Plan intake](02-plan-intake.md) — whole-farm plan → queued orders.
3. [Priority sort](03-priority-sort.md) — `sortWorkOrders` comparator and callers.
4. [Preemption](04-preemption.md) — `preemptForHigherPriority` reachability.
5. [Selection](05-selection.md) — `selectNextQueuedOrder` and aging.
6. [Dispatch loop](06-dispatch-loop.md) — `runScheduler` live wiring.
7. [Starvation check](07-starvation-check.md) — cross-priority progress.
8. [Evidence and settlement](08-evidence-and-settlement.md) — final verdict.
9. [Findings and fixes](findings-and-fixes.md) — severity-ranked.

## Verdict

**Priority arbitration is live and deterministic; the "without starvation" promise is only partly true.** All named helpers have live dispatch callers and chosen orders settle. Within a priority class, enterprises round-robin. Across priority classes, strict priority plus same-enterprise-only aging can starve an undated or deeply lower-priority order; preemption is machine-bound, so crew-slot contention cannot displace lower-priority work; and the fairness unit silently falls back to `fieldId`.

## Design grounding

Read all non-test `lat.md/*.md` plus root `README.md`; anchors `lat.md/scheduler.md#Scheduling loop`, `#Carry-over and resume`, `lat.md/runner-scripts.md#Whole-farm planning and budgeting`, `lat.md/state-model.md#Active domains`.
