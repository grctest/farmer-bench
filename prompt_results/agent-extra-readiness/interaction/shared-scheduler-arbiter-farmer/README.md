# Shared-scheduler arbiter farmer - audit index

Prompt: `prompts/extra-prompts/interaction/02-shared-scheduler-arbiter-farmer.md`
Project: FarmBench at `/workspace/farmer-bench`
Lens: multi-enterprise work orders are prioritized without starvation.

Source-only audit. No app, dispatcher probe, model provider or test suite was run;
runtime-dependent claims are marked **not re-probed**.

## Verdict

**PARTIAL.** The anti-starvation machinery is real and live: `sortWorkOrders`
round-robins across enterprise buckets inside each priority band
(`src/farmbench/engine/scheduler/work-orders.ts:1512-1556`), `selectNextQueuedOrder`
bypasses strict priority for the oldest queued order after 40 ticks
(`:1689-1716`), and `preemptForHigherPriority` is reached from the live dispatch
loop through `preemptQueuedOrder` (`src/farmbench/engine/scheduler/index.ts:1296`,
`:1567-1601`). But the "enterprise" dimension is not actually wired: no work-order
creator ever sets `enterpriseId` (it always defaults to `fieldId`,
`work-orders.ts:608`), no creator sets a non-zero `priority` (`:630`), and the
whole-farm plan never converts intentions into queued orders
(`src/farmbench/engine/farm-plan.ts`, `lat.md/runner-scripts.md#Whole-farm planning and budgeting`).
Arbitration is therefore field-level round-robin with aging, not enterprise priority.

Severity counts: 1 high, 3 medium, 2 low (see `findings-and-fixes.md`).

## Stage index

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | ready |
| 2 | Plan intake | [02-plan-intake.md](02-plan-intake.md) | advisory only |
| 3 | Priority sort | [03-priority-sort.md](03-priority-sort.md) | ready with caveats |
| 4 | Preemption | [04-preemption.md](04-preemption.md) | ready |
| 5 | Selection | [05-selection.md](05-selection.md) | ready with caveats |
| 6 | Dispatch loop | [06-dispatch-loop.md](06-dispatch-loop.md) | ready |
| 7 | Starvation check | [07-starvation-check.md](07-starvation-check.md) | ready with caveats |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | partial / not re-probed |

Ranked findings: [findings-and-fixes.md](findings-and-fixes.md).
Verification record: [verification.md](verification.md).

## Design and source anchors

- `lat.md/scheduler.md` (Scheduling loop, Carry-over and resume, Capacity)
- `lat.md/state-model.md` (Active domains)
- `lat.md/runner-scripts.md` (Whole-farm planning and budgeting)
- `src/farmbench/engine/scheduler/work-orders.ts`, `index.ts`, `carry-over.ts`
- `src/farmbench/tools/registry/scheduler.ts`, `src/farmbench/tools/registry/farm-plan.ts`
- `src/farmbench/engine/observe.ts`, `src/farmbench/tools/registry.ts`

## Fixed setup for any future runtime probe

`--seed 1`, forced ruleset `realism_v1`, canonical opening `standard`, 365 days
(1,460 ticks). Not executed in this audit.
