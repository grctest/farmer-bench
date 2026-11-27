# Stage 3 — Pricing and settlement math (`crop insurance policy`)

**Stage verdict: Functional (source-verified).**

| Gate | Evidence |
|---|---|
| Tools | `report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial`. |
| Engine | `indemnityCents(guarantee, actual, price, acres)` (`insurance-engine.ts:228-236`); `preventedPlantingCents` 0.55 (`:239-245`); `preventedPlantingCentsForCrop` calibrated factor (`:248-258`); `preventedPlantingClaimKey` dedupe (`:339-345`); `insuranceAppealDecision` 60-day evidence window (`:407+`). |
| Handler | Enrollment ignores caller price/premium (stage 2); prevented-planting claim derives amount from state (per `lat.md/information-programs.md:37`). |
| Scheduler/Night | `insuranceSettlementNight` calls `indemnityCents` on measured shortfall vs APH × coverage (`finance/insurance-night.ts:233-238`); `settlementSweepsNight` settles prevented planting (`finance/lending-night.ts:112`). |
| State/invariants | `assertInsuranceState` requires a noticed, documented, covered claim for a positive `settledCents` (`invariants-insurance.ts`). |
| Observation/alert | Denial notices, adjuster hold, claim counts in `get_insurance_status`. |
| Ledger/NAV | Indemnity posts balanced `cash`/insurance income leg; receivables/cash counted once in NAV. |
| Symbols | `insurance-engine.ts#indemnityCents/#preventedPlantingCents/#preventedPlantingClaimKey`; `finance/insurance-night.ts#insuranceSettlementNight`. |

**Evidence matrix:** indemnity live at settlement and in `insurance-night.ts` — source-verified; caller price cannot set payout — source-verified; appeal/denial machinery present — source-verified.

**No finding at this stage.** **Regressions:** positive — a covered shortfall pays `indemnityCents` exactly once; negative — a paid claim without a noticed/documented claim fails invariants.
