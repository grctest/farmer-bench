# Stage 6 — Amendment

Surfaces: per-field `record_crop_plan` replacement vs whole-farm
`record_farm_plan amend:true` re-baselining.

## Evidence matrix

| Gate | Tool / schema | Registration & availability | Handler → engine | Scheduler/Night | Persisted / invariants | Observation | Ledger/NAV | Symbols | Class / verdict |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `record_farm_plan` (`farm-plan.ts:18-60`): handler **forwards** `amend: input.amend===true` (`:46`) | M/A/E | `recordFarmPlan`: amend-without-plan ⇒ `PRECONDITION_FAILED`; first-plan-with-existing ⇒ `PRECONDITION_FAILED` (`farm-plan.ts:112-118`); retains all revisions, id `FARMPLAN-${year}-${plans.length+1}` monotonic by retention (`:130`) | n/a | `supersedes`, `revision`, `filedDay` persisted; `assertFarmPlanState` in hub | `get_farm_plan_status` + `farmPlanAlerts` (unfiled/amended) | variance vs ledger (`farmPlanVariance:172-201`) | SV — pass |
| Exposed | `record_crop_plan` amend | handler constructs engine input **without** `amend` (`field-work.ts:1692-1706`) | engine `recordCropPlan` supports `amend` (`crop-plan.ts:332-334` guard, `:352-357` revision/supersedes) but the guard is unreachable publicly; any repeat filing supersedes regardless | n/a | prior removed from retained list (`:335`); new id reuses length-based number ⇒ second amendment's id equals the superseded id (Stage 2) | `get_field_budget` latest-by-revision still resolves | none | SV — **fail, R-03 Medium** |
| Effective | plan-vs-actual divergence transparency | — | `cropPlanLedgerVariance` compares planned cost vs field-tagged ledger debits + lot values (`crop-plan.ts:253-288`); farm variance vs financial report (`farm-plan.ts:172-201`) | — | actual planting/history write their own truth (Stages 1/5) | divergence observable after the fact, not at planting | readouts only | SV — pass |
| Reachable | mid-season change recovery | agent can always file a new whole-farm amend and a new per-field plan (implicit supersede) | — | — | — | `get_farm_plan_variance` with explicit `planId` returns that revision's variance (`farm-plan.ts` handler `:73-87`) | — | SV — pass with R-03 idempotence caveat |

## Trace

The asymmetry is the finding: the whole-farm handler forwards `amend` and the
engine enforces first-vs-amend discipline; the per-field handler drops it,
so the engine's `PRECONDITION_FAILED` guard and the caller's intent are both
lost, and implicit supersede makes "amend" indistinguishable from "filed a
different plan by accident". Combined with the length-based id reuse, audit
references (`supersedes` pointing at its own id) degrade. Exact fix in
`findings-and-fixes.md` R-03.

**Stage verdict: Partially functional (R-03).** Runtime not re-probed.
