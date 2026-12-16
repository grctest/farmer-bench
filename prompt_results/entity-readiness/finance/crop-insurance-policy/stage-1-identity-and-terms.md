# Stage 1 — Identity and terms (crop insurance)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Exposed | `enroll_insurance` (order 23), `report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial` in `src/farmbench/tools/registry/insurance.ts`; `get_insurance_status` in the observe group | Pass |
| Deadlines state-derived | `#policyDeadlineDay(policy, field)` reads the persisted policy; `#createInsurancePolicy` writes `RMA_INSURANCE_DEADLINES` (74/196/227/344) from `RMA_DEADLINES` | Pass |
| Prevented-planting factor | `#preventedPlantingCents(acres, guarantee, factor = 0.55)`; per-crop factor via `rmaPreventedPlantingFactor` (corn 0.55) | Pass |
| Caller premium/price rejected | `enroll_insurance` ignores and echoes `aph`, `projectedPriceCents`, `premiumRate`, `subsidyPct`; premium comes from `rmaInsurancePremiumCents`, subsidy from `INSURANCE_RATES` | Pass |
| Status readout | `get_insurance_status` decodes policies and the seven-day claim hold | Pass |

Trace: `createInsurancePolicy` → persisted `InsurancePolicy` with `deadlines`; `policyDeadlineDay` is the single calendar read. No finding.
