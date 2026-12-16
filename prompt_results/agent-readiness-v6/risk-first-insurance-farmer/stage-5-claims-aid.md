# Stage 5 - Claims and aid

Verdict: **Fully functional**.

Goal: crop loss, prevented planting, appeals, non-crop claims, disaster aid and grants settle from event/policy/asset evidence with windows, documents, dedupe and a real Night caller.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Crop loss report | `report_crop_loss` (`src/farmbench/tools/registry/insurance.ts:415`) -> `reportCropLossNotice` (`insurance-engine.ts:1063`), 72-hour notice, adjuster hold | source-verified |
| Readiness | `cropClaimReadiness` (`insurance-engine.ts:1128`) enforced at year-end (`src/farmbench/engine/finance/insurance-night.ts:310`) | source-verified |
| Prevented planting | `claim_prevented_planting` tool -> `preventedPlantingClaimKey` dedupe; `settleDuePreventedPlanting` (`insurance-engine.ts:649`) called from `src/farmbench/engine/finance/lending-night.ts:113` | source-verified |
| Appeal | `appeal_insurance_denial` -> `insuranceAppealDecision` (`insurance-engine.ts:798`; tool `insurance.ts:1011`), 60-day window, outcomes `not_denied`/`late`/`insufficient_evidence`/`accepted` | source-verified |
| Non-crop claim | `claim_non_crop_loss` (`insurance.ts:1442`) - notice from observed loss, coinsurance, once key (prompt 115 stage 4) | source-verified |
| Disaster aid | `claim_disaster_aid` (`src/farmbench/tools/registry/disaster-aid.ts:87`) -> `evaluateDisasterAid` with current-event check, 30-day notice, documents, acre cap, shared pools, 45-day receivable lag | source-verified |
| Grants | `apply_grant` -> `evaluateExtendedProgram` (`src/farmbench/engine/programs.ts`) with filed loss documents, acreage report and active insurance | source-verified |
| Denial codes | registered in `TOOL_RESULT_CODES` and `DOMAIN_REJECTION_CODES` | source-verified |

## Gate Results

All applicable gates pass: evidence is persisted state, dedupe keys prevent repeat payment, denials are typed, and prevented planting has a live Night settlement.

No findings at this stage.
