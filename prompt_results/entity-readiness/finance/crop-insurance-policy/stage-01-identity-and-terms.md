# Stage 1 — Identity and terms (`crop insurance policy`)

**Stage verdict: Partially functional (source-verified; CI-01).**

| Gate | Evidence |
|---|---|
| Tools | `enroll_insurance` (order ~23.1, phone M/A/E), `report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial`, `get_insurance_status`. |
| Registration | One entry each; `get_insurance_status` is phase `*` in the observe group (`observe.ts:1133-1139`). |
| Handler | Enrollment resolves the crop from `RMA_CROP_PROFILES`, coverage from `[65,75,80,85]`, and passes RMA deadlines (`tools/registry/insurance.ts:147-229`). |
| Engine | `createInsurancePolicy` defaults deadlines 15/137/200 (`insurance-engine.ts:171-175`) and accepts explicit overrides; `RMA_INSURANCE_DEADLINES` forwards calibrated 74/196/227 (`:50-55`; `calibrated-finance.ts:215-225`); `preventedPlantingCents` default factor 0.55 (`:239-245`). |
| Scheduler/Night | Billing/settlement use the persisted policy deadlines. |
| State/invariants | `assertInsuranceState` validates unique ids, non-negative money, notice/document coherence (`invariants-insurance.ts`). |
| Observation/alert | `get_insurance_status` publishes `rmaDeadlines` (`observe.ts:1199`) and decoded policies. |
| Ledger/NAV | Premiums/indemnities post balanced entries at Night. |
| Symbols | `insurance-engine.ts#createInsurancePolicy/#RMA_INSURANCE_DEADLINES/#preventedPlantingCents`; `calibrated-finance.ts#RMA_DEADLINES`. |

## Evidence matrix

| Prompt claim | Evidence class | Result |
|---|---|---|
| Deadlines 15/137/200 | source-verified refutation for live path | Those are only defaults at `insurance-engine.ts:171-175`; the public tool passes `RMA_INSURANCE_DEADLINES` = 74/196/227 (`calibrated-finance.ts:215-225`), which status publishes. CI-01. |
| `preventedPlantingCents` factor 0.55 | source-verified | Default parameter 0.55 (`insurance-engine.ts:239-245`) and calibrated crop factor 55/60% (`:248-258`). |
| Terms state-derived, caller price/deadline rejected | source-verified | `insurance.ts:187-192` echoes ignored `aph`, `projectedPriceCents`, `premiumRate`, `subsidyPct`; deadlines are not read from args. |

**Finding CI-01 (Medium):** correct the prompt/design doc to the calibrated deadlines or make the fallback explicit as legacy. **Regressions:** positive — status and enrollment agree on 74/196/227; negative — a caller `premiumDueDay` cannot change the stored policy deadline.
