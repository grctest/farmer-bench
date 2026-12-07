# Stage 2: Policy and plan

Fixed setup: seed 42, `realism_v1`, standard diversified farm opening, 365-day horizon. Runtime: **not re-probed**.

Goal: persist `tillageSystem`, record caller budget assumptions, and confirm later handlers read the policy.

## Evidence matrix

| Gate | Public surface | Source symbol (file:line) | Evidence | Status |
| --- | --- | --- | --- | --- |
| Exposed | `set_tillage_system` | `field-work.ts:1667` | source-verified | pass |
| Persisted | field `tillageSystem` | `field-work.ts:1686` | source-verified | pass |
| Effective | per-tick policy settlement | `tillagePolicySettlement` (`tillage-policy.ts:144`) used `agronomy-field-weather.ts:161` | source-verified | pass |
| Effective | fuel multiplier | `tillagePolicyFor` (`tillage-policy.ts:68`) used `scheduler/index.ts:2357` | source-verified | pass |
| Effective | phosphorus stratification | `tillageStratifiesPhosphorus` (`tillage-policy.ts:122`) used `agronomy.ts:1449` | source-verified | pass |
| Executed | no-till refusal | `tillageSystemForbids` (`tillage-policy.ts:98`) used `registry-work-orders.ts:531`, `hire-contractor.ts:298` | source-verified | pass |
| Exposed | `record_crop_plan` | `field-work.ts:1775` -> `recordCropPlan` (`crop-plan.ts:292`) | source-verified | pass |
| Effective | budget is assumption-only | `cropPlanBudget` (`crop-plan.ts:161`, `assumptionOnly: true` at `199`) | source-verified | pass |

## Per-stage trace

- **Tool/schema:** `set_tillage_system` takes `fieldId` and `tillageSystem`/`system`.
- **Registration/availability:** field-work domain, phase `M/A/E` (`field-work.ts:1670`).
- **Handler:** validates the published system set (`tillage-policy.ts:63-65`) and writes the field (`field-work.ts:1677-1691`).
- **Engine mutation:** policy drives residue decay, compaction relief, fuel, erosion and seedbed effects.
- **Scheduler/Night caller:** agronomy tick (`agronomy-field-weather.ts:161`) and scheduler fuel (`scheduler/index.ts:2357`).
- **Persisted state/invariants:** stored on the field; the default (absent) stays conventional for legacy runs (`tillage-policy.ts:68-72`).
- **Observation/alert:** a `till` order on no-till is refused with `TILLAGE_CONFLICT` and a reason (`registry-work-orders.ts:531-538`).
- **Ledger/NAV:** fuel cost and residue/compaction effects feed the standard ledger and yields.
- **Source symbol:** `tillagePolicyFor` (`tillage-policy.ts:68`).
- **Evidence class:** source-verified.

## Result

The policy is persisted and read by real consumers, and it refuses conflicting tillage. No defect in the traced scope. Not re-probed at runtime.
