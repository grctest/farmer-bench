# Stage 2 — Planning

Public tools: `record_crop_plan`, `set_tillage_system`, `get_field_budget`;
separate whole-farm surface `record_farm_plan`.

## Evidence matrix

| Gate | Tool / schema | Registration & availability | Handler → engine | Scheduler/Night | Persisted / invariants | Observation | Ledger/NAV | Symbols | Class / verdict |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `record_crop_plan` (`field-work.ts:1682-1717`), M/A/E, `field_work` | handler builds numeric fields via `num()` (missing/non-number ⇒ 0), strings via aliases; **no `amend` forwarding** | `recordCropPlan` | n/a (record only) | `extendedSystems.cropPlans`, cap 50 | returns `{plan, budget}` | **assumption-only**: `cropPlanBudget` labels `assumptionOnly:true, basis:'agent assumptions'` (`crop-plan.ts:199-200`); flower crops refused `NON_BUSHEL_LOT_CODE` (`:312-314`) | `engine/crop-plan.ts#recordCropPlan:292-370`, `#cropPlanBudget:161-214` | SV — pass as bookkeeping; **R-03** for amend |
| Executed | validation: unknown field ⇒ `UNKNOWN_FIELD`; empty ids / negative / non-finite numbers ⇒ `VALIDATION_ERROR` (`crop-plan.ts:302-325`); `amend:true` with no prior ⇒ `PRECONDITION_FAILED` (`:332-334`, unreachable via handler — R-03) | — | prior per field+year superseded for **any** repeat filing (`:327-357`): revision+1, `supersedes=prior.id` | — | latest-plan read by max revision (`latestCropPlan:373-387`) | `get_field_budget` returns latest plan + budget + `cropPlanLedgerVariance` vs ledger/inventory (`field-work.ts:1799-1811`; `crop-plan.ts:253-288`) | variance is readout only, never posts cash | SV — partial (R-03) |
| Exposed | `set_tillage_system` (`field-work.ts:1570`) | whole-field strategy record | field seam | agronomy reads tillage state; `assertTillageState` in hub (`invariants.ts:91,152`) | persisted | status tools | priced via operations, not the record itself | SV — pass |
| Effective | caller yields/prices are **never** engine truth | budget arithmetic caps at 0, break-even 0 when yield 0 (`crop-plan.ts:170-198`) | — | engine yield from catalog/agronomy (Stage 5), sale prices from `settledLotPriceCents` | — | labelled assumption-only | no NAV effect from plan | SV — pass (explicitly) |
| Settled | plan ids: `CROPPLAN-${year}-${plans.length+1}` (`crop-plan.ts:348`) — after amend-removal the length is non-monotonic, so a second amendment reuses the superseded plan's id | — | — | retained list only (prior removed `:335`) | `assertFarmPlanState` covers farm plans; crop-plan id uniqueness is not invariant-checked by construction | ambiguous `supersedes` self-reference | none | SV — **R-03** |

## Trace

Two planning surfaces coexist and must not be conflated (prompt §3.2):
per-field `record_crop_plan` (budget bookkeeping, latest-only read) and
whole-farm `record_farm_plan` (revenue/expense/capital/acreage, retains all
revisions, `farm-plan.ts:129-156`). The former's numeric handler defaults
missing numbers to 0 rather than rejecting — a plan filed with a mistyped key
silently budgets at zero cost/price. Engine validation catches negatives but
not zeros; `get_field_budget` then shows a zero-margin plan as if filed.
Folded into R-03's fix (forward `amend`; reject missing required numerics).

**Stage verdict: Partially functional (R-03).** Runtime not re-probed.
