# Stage 5 — Claims and aid

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon, runtime **not re-probed**.

Tools: `report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial`, `claim_non_crop_loss`, `claim_disaster_aid`, `apply_grant`.

## Evidence matrix

| Gate | Source symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Crop loss notice | `src/farmbench/engine/insurance-engine.ts#reportCropLossNotice` | source-verified | 72h notice, 7-day adjuster hold. |
| Claim readiness | `src/farmbench/engine/insurance-engine.ts#cropClaimReadiness` | source-verified | Year/timeliness/documents. |
| Documents are state-derived | `src/farmbench/engine/insurance-engine.ts#claimDocumentsFiledForCrop` + `insurance.ts:507-511` | source-verified | `MISSING_DOCUMENT` from state, caller `documentsComplete` ignored. |
| Indemnity | `src/farmbench/engine/insurance-engine.ts#indemnityCents` / `#indemnityCentsFromPolicy` | source-verified | APH × coverage × price from policy. |
| Night settlement | `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight` (line 268, 310) | source-verified | Settles `indemnityCentsFromPolicy` + `cropClaimReadiness`. |
| Denial + appeal | `insurance.ts:750-901`, `src/farmbench/engine/insurance-engine.ts#insuranceAppealDecision` | source-verified | Denial persisted; appeal window 60 days; overturned pays once. |
| Prevented planting | `claim_prevented_planting` + `src/farmbench/engine/insurance-engine.ts#settleDuePreventedPlanting` | source-verified | Guarantee/factor from policy; dedupe key. |
| PP Night caller | `src/farmbench/engine/finance/lending-night.ts:45,126` | source-verified | Live caller settles due PP. |
| Non-crop loss | `src/farmbench/engine/non-crop-insurance.ts#resolveNonCropLoss` / `#claimPayoutCents` / `#claimNoticeMet` | source-verified | Loss must be incident/event/book-value backed; hint clamped. |
| Dedupe | `nonCropSettledClaimKey` (line 1243-1259), `preventedPlantingClaimKey` | source-verified | `ALREADY_FILED` on repeats. |
| Disaster aid | `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid` + `disaster-aid.ts` registry | source-verified | Event-linked decision. |

## Trace

- Exposed: each claim tool one entry; required alternatives in schema.
- Reachable: policy + event/asset evidence required before a claim is accepted.
- Executed: handlers persist policy notices, scheduled PP items, non-crop claim keys.
- Effective: settlement reads persisted policy/evidence, never caller loss labels.
- Observable: specific codes `INSURANCE_CLAIM_LATE`, `MISSING_DOCUMENT`,
  `UNLINKED_EVENT`, `ACREAGE_REPORT_MISSING`, `INVALID_ACRES`, `CLAIM_DENIED`, `APPEAL_DENIED`.
- Settled: paid once via keys; appeal pays immediately and is recorded `already_appealed`.
- Recoverable: denial → appeal inside 60-day window is a live path.

## Verdict

**Fully functional (source-supported).** Claims, denial/appeal and prevented-planting
settlement are state-derived with live Night callers and dedupe. Runtime not re-probed.
