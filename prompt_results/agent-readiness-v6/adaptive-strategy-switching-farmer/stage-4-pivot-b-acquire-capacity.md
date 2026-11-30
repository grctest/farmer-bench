# Stage 4 — Pivot B: acquire capacity

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Fully functional by source**.

## Scope

`create_lease`/`buy_land`, `hire_worker`, `buy_machine`, `activate_work_order`; newly materialized fields and hired hands must enter `plant_field`, `get_action_capacity` and scheduler qualification on the same run.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | Lease, labor, machinery and scheduler tools registered once with real actions. | `src/farmbench/tools/registry/leases.ts#leasesToolEntries`; `labor.ts#laborToolEntries`; `machinery.ts#machineryToolEntries`; `scheduler.ts#schedulerToolEntries` | source-verified | Pass |
| Reachable | Cash and phase gates; materialized field ids from lease/purchase. | `registry.ts#availableToolsForState`; `engine/lease-engine.ts#createLeaseAgreement` | source-verified | Pass |
| Executed | Handlers create fields/workers/machines and work orders; dispatcher validation applied. | `src/farmbench/engine/labor-system.ts#createLaborSystem`; `tools/registry/finance.ts#financeToolEntries` | source-verified | Pass |
| Effective | Capacity reads include new hands/fields; scheduler qualification uses them. | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`; `engine/agronomy.ts` | source-verified | Pass |
| Observable / recoverable | Work-order activation and capacity notices name enabling tools. | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Pass |
| Settled / durable | Lease/rent/hire/machinery postings balanced once; ids unique. | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `state/invariants.ts#assertStateInvariants` | source-verified | Pass |
| Repeatable / economical | Second acquisition structurally available; profitability not probed. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** four tool families named in scope.
- **Registration / availability predicate:** cash/phase/domain gates.
- **Handler:** creates land tenure, worker, machine, work order.
- **Engine mutation:** fields/workers/machines/work orders persisted.
- **Scheduler / Night caller:** capacity computed from persisted resources; work orders activated through scheduler.
- **Persisted state / invariants:** unique field/worker/machine ids.
- **Observation / alert:** enabling tools on rejections.
- **Ledger / NAV / settlement:** rent/purchase/hire costs posted once; assets in NAV.

## Positive path

Lease a field and hire a worker mid-season; assert the new field is plantable and capacity includes the worker on the same run.

## Negative / guard path

Insufficient cash or a duplicate id returns a typed rejection without creating capacity.

## Findings raised in this stage

None. See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence caveat

Source-only at `b170effb`; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/systems.ts#createStandardSystems`, `src/farmbench/engine/scheduler/carry-over.ts#setResumeConditions`, `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`. Historical stage analysis above is retained; no runtime probe was run.
