# Stage 5 — Work-order interaction

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Fully functional by source**.

## Scope

Competing `plant_field`, `harvest_field`, forage and livestock chores; activation, scheduler priority, preemption, carry-over, pause/resume and overdue auto-cancel without losing an enterprise's work.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | Work-order creation/activation/scheduler tools registered once. | `tools/registry/scheduler.ts#schedulerToolEntries`; `tools/registry-work-order-activation.ts` | source-verified | Pass |
| Reachable | Activation requires qualified capacity and field binding. | `engine/scheduler/capacity.ts#capacityResourcesForState`; `scheduler/index.ts#runScheduler` | source-verified | Pass |
| Executed | `runScheduler` binds resources, queues and activates orders; carry-over applies `autoResumeDecision`. | `scheduler/work-orders.ts#createWorkOrder`; `scheduler/carry-over.ts#autoResumeDecision` | source-verified | Pass |
| Effective | Contention resolves through shared capacity; overdue orders carry/pause rather than silently drop. | `scheduler/carry-over.ts`; `scheduler/index.ts#runScheduler` | source-verified | Pass |
| Observable / recoverable | Pause/resume notices and enabling tools disclosed. | `engine/observe.ts#buildObservation` | source-verified | Pass |
| Settled / durable | Work orders persist across tick/phase/year boundary; idempotency keys. | `state/invariants.ts#assertStateInvariants` | source-verified | Pass |
| Repeatable / economical | Second work cycle structurally available; profitability not probed. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** plant/harvest/forage/livestock work-order tools.
- **Registration / availability predicate:** qualified resources.
- **Handler:** work-order creation/activation/pause/resume.
- **Engine mutation:** work-order state persisted.
- **Scheduler / Night caller:** `runScheduler` each tick.
- **Persisted state / invariants:** idempotency and uniqueness checked.
- **Observation / alert:** enabling tools on rejection.
- **Ledger / NAV / settlement:** no duplicate work cost.

## Positive path

Queue competing orders from both domains and confirm both activate under shared capacity without loss.

## Negative / guard path

Pause and let an order go overdue; assert carry-over/resume rather than silent cancellation.

## Findings raised in this stage

None. See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence caveat

Source-only at `b170effb`; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement`, `src/farmbench/engine/bees.ts#colonyWaterHaulCostCents`, `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics`. Historical stage analysis above is retained; no runtime probe was run.
