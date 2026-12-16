# Shared-scheduler arbitration - agent-readiness audit

Lens: multi-enterprise work orders are prioritized without starvation.
Persona: an AI agent on a fixed-seed (`--seed 1`) 365-day season queues work for
several enterprises (crop, livestock, hauling), deliberately mixing a
high-priority and a low-priority enterprise, and watches what the scheduler
dispatches each phase.

**Verdict: READY-WITH-GAPS.** The live dispatch loop really uses the fair
comparator: enterprise round-robin inside a priority bucket and a 40-tick
starvation escape. The gaps are that priority is caller-supplied with no engine
clamp, aging only starts at 40 ticks (ten days), and a whole-farm plan does not
create work orders at all.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Queue + priority + enterprise are in the observation. |
| 2 | Plan intake | [02-plan-intake.md](02-plan-intake.md) | `recordFarmPlan` is a budget record, not an order source. |
| 3 | Priority sort | [03-priority-sort.md](03-priority-sort.md) | `sortWorkOrders` interleaves enterprises per priority. |
| 4 | Preemption | [04-preemption.md](04-preemption.md) | Reachable from dispatch via `preemptQueuedOrder`. |
| 5 | Selection | [05-selection.md](05-selection.md) | Starvation escape at `STARVATION_WAIT_TICKS` = 40. |
| 6 | Dispatch loop | [06-dispatch-loop.md](06-dispatch-loop.md) | `runScheduler` calls select then settles. |
| 7 | Starvation check | [07-starvation-check.md](07-starvation-check.md) | Bounded wait, but 10 days is long. |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Progress visible per order; no fairness metric. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed
doc/artifact; **runtime-probed** = none (no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
