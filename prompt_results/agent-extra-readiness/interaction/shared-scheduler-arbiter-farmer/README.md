# Shared-scheduler arbitration — agent-readiness audit

**Lens:** multi-enterprise work orders are prioritized without starvation.

**Persona:** an AI agent on a fixed-seed (`--seed 1`) 365-day season that files a
whole-farm plan, queues work for several enterprises, deliberately mixes a
high-priority and a low-priority order, watches what the scheduler dispatches
each phase, and reconciles completions against the ledger.

**Verdict: READY-WITH-GAPS.** The suspected "strict priority comparator that
ignores enterprise identity" is **not present** in this checkout. The live
dispatch path does use a deterministic, enterprise-aware comparator, preemption
is reachable from a real tick, and a 40-tick starvation escape exists. The
remaining gaps are that (a) no public tool lets the agent set a work order's
`enterpriseId`, so the comparator's "enterprise" is the field id by default;
(b) the live selector collapses the comparator's enterprise round-robin to the
head enterprise; (c) priority is unbounded and settable only after the fact;
(d) the whole-farm plan is a budget record, not an order source; and (e) no
committed fairness metric proves per-enterprise progress.

**Evidence labels**
- **source-verified** = read in this checkout (all findings below).
- **committed-artifact** = doc/reference file read in this checkout.
- **runtime-probed** = **none**. Per operator constraint no test, dispatcher
  probe, or live model call was run (no `--seed 1` probe). All findings cite a
  file/symbol pair with its live-caller chain.
- **historical** = the prior report in this folder, treated only as a lead.

Docs read: the non-test `lat.md` doc set and root `README.md`, with focus on
`lat.md/scheduler.md#Scheduling loop`, `#Work orders`, `#Carry-over and resume`;
`lat.md/runner-scripts.md#Whole-farm planning and budgeting`;
`lat.md/state-model.md#Active domains`; `lat.md/simulation.md#Tick ordering`;
`lat.md/tools.md`, `lat.md/tool-catalog.md`, `lat.md/web-client.md`.
No `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**` doc was used
as evidence.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Queue, priority, enterprise and a `fairness` read are all observable before dispatch. |
| 2 | Plan intake | [02-plan-intake.md](02-plan-intake.md) | `recordFarmPlan` is a budget record; field-work tools mint orders with `priority=0`, `enterpriseId=fieldId`. |
| 3 | Priority sort | [03-priority-sort.md](03-priority-sort.md) | `sortWorkOrders` interleaves enterprises inside each priority bucket; live callers confirmed. |
| 4 | Preemption | [04-preemption.md](04-preemption.md) | `preemptForHigherPriority` is reachable via `preemptQueuedOrder` from `runScheduler`. |
| 5 | Selection | [05-selection.md](05-selection.md) | 40-tick starvation escape works, but the selector collapses round-robin to the head enterprise. |
| 6 | Dispatch loop | [06-dispatch-loop.md](06-dispatch-loop.md) | `runScheduler` calls sort/preempt/select and settles chosen orders (ledger, inventory, completion). |
| 7 | Starvation check | [07-starvation-check.md](07-starvation-check.md) | Low priority eventually runs (~10 days); bounded by overdue bumps and auto-cancel. Not re-probed. |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Per-order progress is observable; no committed per-enterprise fairness artifact. |

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked
findings, exact file/symbol fixes, and the "Resolved since prior audit" section.
