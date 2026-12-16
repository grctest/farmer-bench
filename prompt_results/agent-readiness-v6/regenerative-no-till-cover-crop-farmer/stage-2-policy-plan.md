# Stage 2 - Policy and plan

Verdict: **Partially functional**.

Goal: `set_tillage_system` persists the policy, `record_crop_plan` records assumptions, `get_field_budget` reads them, and later operation handlers read the policy - while caller budget assumptions stay distinct from realized ledger/yield truth.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Tillage table | `TILLAGE_POLICIES` (`src/farmbench/engine/tillage-policy.ts`), `tillagePolicyFor` reads `FieldState.tillageSystem`, defaults to conventional | source-verified |
| Tool | `set_tillage_system` (`src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`) persists on the field | source-verified |
| Plan | `recordCropPlan` (`src/farmbench/engine/crop-plan.ts`), bounded by `MAX_CROP_PLANS`; `cropPlanBudget` prices caller assumptions only | source-verified |
| Variance | `cropPlanLedgerVariance` (`crop-plan.ts:261-274`) sums ledger debits whose `postingFieldId(posting)` equals the plan field, plus inventory value of the crop |
| Attribution | only `src/farmbench/engine/crop-completion-harvest.ts:515,556` call `withPostingFieldId` - two harvest repair postings. Seed, fertilizer, chemical, field-work, storage and sale postings carry no field id | source-verified |
| Completion | `applyFieldOperationCompletion` (`src/farmbench/engine/crop-operations.ts`) refuses a `till` order on a no-till field via `tillageConflictReason`, applies residue retention and policy-scaled fuel/wear | source-verified |

## Gate Results

- Exposed/reachable/executed: pass - policy persists and completion reads it.
- Effective: **partial** - the variance report understates realized cost because most debits are unattributed (F22-01).
- Observable: pass - budget vs variance readout.
- Settled/durable: pass - plan records persist and the ledger is not altered.
- Repeatable: pass - annual plans and amendments.

Finding: F22-01 (Medium).
