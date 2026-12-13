# Stage 6 - Amendment

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Fully functional for both plan surfaces.** `record_crop_plan` forwards `amend`, bumps the revision, records `supersedes`, and re-baselines the budget/variance readout; `record_farm_plan` enforces one plan per year unless amended and computes variance from the ledger. Plans are advisory, so divergence from actual planting is visible only through the variance reads.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `record_crop_plan amend` | `field-work.ts:1802` | forwards `amend` | revision, supersedes | - | bounded store | budget readout | no posting | `src/farmbench/engine/crop-plan.ts:326-358` | source-verified |
| Exposed | `record_farm_plan amend` | `farm-plan.ts:22` | forwards `amend` | revision, supersedes | - | bounded store | variance | no posting | `src/farmbench/engine/farm-plan.ts:108-165` | source-verified |
| Executed | amend without prior | - | - | refuses | - | - | `PRECONDITION_FAILED` | - | `crop-plan.ts:332-334`; `farm-plan.ts:108-112` | source-verified |
| Effective | variance re-baseline | - | `cropPlanVarianceReadout` | none | - | reads plan | price/yield variance | - | `crop-plan.ts:216-246` | source-verified |
| Effective | ledger variance | - | `cropPlanLedgerVariance` | none | - | ledger + inventory | realized vs planned | read-only | `crop-plan.ts:248-288` | source-verified |
| Effective | farm variance | - | `farmPlanVariance` | none | - | ledger for plan year | revenue/expense variance | read-only | `farm-plan.ts:172-253` | source-verified |
| Durable | cap | - | - | refuses | - | `MAX_CROP_PLANS`, `MAX_FARM_PLANS` | `RECORD_CAP_EXCEEDED` | - | `crop-plan.ts:326-338`; `farm-plan.ts:113-115` | source-verified |

## Trace

- A crop-plan amendment replaces the prior same-field, same-year plan, assigns
  `revision = prior + 1` and `supersedes = prior.id`, and keeps the bounded
  store (`crop-plan.ts:326-358`).
- Farm plans are one-per-year: a second non-amend filing is refused, while an
  amendment chains a revision (`farm-plan.ts:100-165`).
- Variance is a pure read: crop budget vs reference and vs ledger/inventory,
  farm revenue/expense vs the plan year's ledger (`crop-plan.ts:216-288`;
  `farm-plan.ts:172-253`). Neither posts.
- Planting never consults a plan, so a plan is not binding; divergence is
  observable only through these reads.

## Findings

- **RP-05 (Medium, cross-reference).** The amended plan can be shadowed by a prior year's higher revision in the `latestCropPlan` read.
- **RP-10 (Low).** No tool compares the recorded plan to actual planted crop/acres for a field; `cropPlanLedgerVariance` compares money only. A planted crop that differs from the plan is not flagged.
