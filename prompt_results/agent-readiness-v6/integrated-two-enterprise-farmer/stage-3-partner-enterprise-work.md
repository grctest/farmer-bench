# Stage 3 — Partner enterprise work

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Fully functional by source**.

## Scope

Feed, water, care, health, planting, spraying, harvest and work orders for the second domain; verify `get_action_capacity`, qualification and whether one enterprise can starve the other.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All care/work tools registered once with real action sets. | `tools/livestock/registry-livestock.ts#manageLivestock`; `tools/registry/field-work.ts#fieldWorkToolEntries`; `registry/scheduler.ts#schedulerToolEntries` | source-verified | Pass |
| Reachable | Qualified resources and capacity gates; work orders bind fields/herds. | `engine/scheduler/capacity.ts#capacityResourcesForState`; `engine/scheduler/index.ts#runScheduler` | source-verified | Pass |
| Executed | Handlers mutate both domains; work orders queued/activated through scheduler. | `runner/dispatcher.ts#invokeTool`; `scheduler/work-orders.ts#createWorkOrder` | source-verified | Pass |
| Effective | Shared capacity contends; starvation risk visible in capacity reads. | `scheduler/capacity.ts#capacityResourcesForState`; `engine/agronomy.ts` | source-verified | Pass |
| Observable / recoverable | Capacity and enabling-tool notices disclosed. | `engine/observe.ts#buildObservation` | source-verified | Pass |
| Settled / durable | Work-order state and domain state persist; invariants hold. | `state/invariants.ts#assertStateInvariants` | source-verified | Pass |
| Repeatable / economical | Second work cycle structurally available; profitability not probed. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** care/work/scheduler tools named in scope.
- **Registration / availability predicate:** capacity and qualification.
- **Handler:** domain mutations and work-order binding.
- **Engine mutation:** herd/crop/work-order state persisted.
- **Scheduler / Night caller:** `runScheduler` with shared resources.
- **Persisted state / invariants:** mixed-domain validity checked.
- **Observation / alert:** capacity notices.
- **Ledger / NAV / settlement:** work costs posted once.

## Positive path

Run both domains' care with adequate capacity; assert both advance in one tick.

## Negative / guard path

Over-subscribe shared capacity; assert queueing/activation rather than silent starvation.

## Findings raised in this stage

None. See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence caveat

Source-only at `b170effb`; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement`, `src/farmbench/engine/bees.ts#colonyWaterHaulCostCents`, `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics`. Historical stage analysis above is retained; no runtime probe was run.
