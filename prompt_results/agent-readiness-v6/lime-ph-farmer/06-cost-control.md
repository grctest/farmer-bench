# 06 — Cost control

Reconcile soil-test, lime purchase, spreader/kit, fuel/wear and operator costs
against `get_field_budget` and realised yield.

## Public surface traced

| Item | Exact value |
|---|---|
| Read tool | `get_field_budget` (`field_work`, order 24.8, `*`) → `latestCropPlan` → `cropPlanBudget` + `cropPlanLedgerVariance` |
| Cost sources | soil test `1,500 c/composite`; lime `3,500 c/t`; spreader `2,400,000 c`; `lime_spreader_kit` `60,000 c`; per-tick fuel/wear via `postWorkOrderCosts`; operator hours via scheduler/worker wages |
| Engine path | `crop-plan.ts#cropPlanBudget` (assumption-only), `#cropPlanLedgerVariance` (ledger) |
| Scheduler / Night | `runScheduler` posts fuel (`fuel`) and wear (`repairs`) cost against `cash` each tick; no field tag |
| Persisted state | `ledger.postings`, `field.prescriptions`, `extendedSystems.cropPlans`, `finance.cashCents` |
| Observation | plan `budget.assumptionOnly: true`, `basis: 'agent assumptions'`, `ledgerVariance.basis: 'ledger and inventory'` |
| Evidence | `source-verified` |

## What is charged vs what the budget can see

| Cost | Charged? | Visible in `get_field_budget.ledgerVariance`? |
|---|---|---|
| Soil test | yes (balanced ledger, `professional_fees`) | **no** — posting has no `fieldId` |
| Lime purchase | yes (`order_input` debits cash, adds inventory) | n/a (purchase, not a field posting) |
| Lime **application** expense | **no** on zoned fields (`F-LP-01`) | no |
| Spreader + kit | yes (capital purchase) | no (not a field posting) |
| Fuel / wear | yes (`postWorkOrderCosts` → `fuel`/`repairs`) | **no** — posting has no `fieldId` |
| Operator hours | yes (worker wage/pay accrual or owner hours) | no |
| Harvest completion repairs | yes | **yes** (the only writer of `withPostingFieldId`) |

`cropPlanLedgerVariance` filters `postings` by `postingFieldId(posting) ===
plan.fieldId`. Source search shows `withPostingFieldId` is only called from
`crop-completion-harvest.ts`, so the "realized cost" is effectively harvest
completion repairs only. A pH farmer who compares the plan budget with
`ledgerVariance` will therefore understate the cost of soil tests, lime and
field work. (`F-LP-05`)

## Caller-authored figures

`cropPlanBudget` prices only caller-supplied
`seedCostCentsPerAcre + fertilizerCostCentsPerAcre + chemicalCostCentsPerAcre`
and `expectedPriceCentsPerBu × targetYieldBuPerAcre`; it is explicitly
`assumptionOnly: true` and must not be treated as a return proof.

## Gate results

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `get_field_budget` read-only, `*` |
| Reachable | Pass | returns `plan: null` when no plan was recorded |
| Executed | Pass | recomputes from plan and ledger |
| Effective | **Partial** | ledger variance misses most field costs |
| Observable / recoverable | Partial | `assumptionOnly` and `basis` are honest, but the variance looks authoritative |
| Settled / durable | Partial | cost postings are real for fuel/wear and purchases; lime application expense is missing on zoned fields |
| Repeatable / economical | Not established | see `07-profit.md` |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| `get_field_budget` returns assumption budget + variance | source-verified | `src/farmbench/tools/registry/field-work.ts` (`get_field_budget`) → `src/farmbench/engine/crop-plan.ts#cropPlanBudget`, `#cropPlanLedgerVariance` |
| Variance filter requires `fieldId`; only harvest tags it | source-verified | `src/farmbench/engine/crop-plan.ts#postingFieldId`, `src/farmbench/engine/crop-completion-harvest.ts#withPostingFieldId` |
| Fuel/wear postings lack `fieldId` | source-verified | `src/farmbench/engine/scheduler/index.ts` (`postWorkOrderCosts` → `applyEffects` `post`) |
| Soil-test postings lack `fieldId` | source-verified | `src/farmbench/tools/registry/field-work.ts` (`Soil testing` posting) |
| Spreader/kit prices | source-verified | `src/farmbench/catalog/data/equipment.json` (`lime_capable_spreader`), `src/farmbench/engine/machinery.ts#MACHINE_FACTORY_OPTIONS` (`lime_spreader_kit`) |
| Lime price | source-verified | `src/farmbench/catalog/data/products/soil_amendment.json` (`lime`, 3,500 c/t) |
