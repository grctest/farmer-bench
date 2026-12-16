# Verification - regenerative no-till/cover-crop farmer

## Recorded inputs

Seed `22`, ruleset `realism_v1`, opening `standard`, horizon 365 days, individual livestock detail. No dispatcher run, provider, `bun test` or check chain: runtime is **not re-probed**.

## Symbols confirmed in current source

| Symbol | Location |
|---|---|
| `TILLAGE_POLICIES`, `tillagePolicyFor`, `TILLAGE_FORBIDDEN_OPERATIONS`, `tillageConflictReason` | `src/farmbench/engine/tillage-policy.ts` |
| `applyFieldOperationCompletion` | `src/farmbench/engine/crop-operations.ts` |
| `INTERCROP_PROFILES`, `plantIntercrop`, `terminateIntercrop`, `intercropFactor`, `INTERCROP_MIN_TERMINATION_AGE_DAYS`, `MIN_COVER_FORAGE_KG_HA` | `src/farmbench/engine/intercropping.ts` |
| `AMENDMENT_PROFILES`, `applySoilAmendment`, `amendmentUptakeFactor`, `amendmentWaterFactor`, `amendmentNitrogenCredit`, `amendmentNitrogenCreditPerTick`, `isActiveAmendment` | `src/farmbench/engine/soil-amendments.ts`, `src/farmbench/engine/crop-nutrients.ts` |
| `recordCropPlan`, `cropPlanBudget`, `cropPlanLedgerVariance`, `postingFieldId`, `withPostingFieldId` | `src/farmbench/engine/crop-plan.ts:19,25,261-274` |
| Field-attributed postings (only two) | `src/farmbench/engine/crop-completion-harvest.ts:515,556` |
| `coverCropNitrogenCredit`, `applyNutrients` | `src/farmbench/engine/soil.ts` |
| Harvest lots | `src/farmbench/engine/harvest.ts#harvestToInventory` |
| Tools | `src/farmbench/tools/registry/intercropping.ts`, `soil-amendments.ts`, `field-work.ts` |

## What the source establishes

- Tillage policy, cover and amendment seams persist, and their factors are read by live agronomy/settlement paths.
- Plan variance attributes cost from only two posting kinds, and termination credit ignores grazing removal.

## What the source cannot establish

- Profitability of the regenerative enterprise over 365 days on a fixed seed.
- The realized yield benefit of amendments and covers, which are partly provisional constants.
