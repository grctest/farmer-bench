# Stage 07 — Safety, PPE and health

Prompt section 3.7.

Evidence class: **source-verified**.

## Evidence matrix

| Check | Result | Symbol | Evidence |
|---|---|---|---|
| Injury can occur | Night `rollInjury` when `hoursWorked >= 6`; ergonomic rate depends on fatigue, PPE and safety cert; serious at `fatigue > 60` uncertified | `engine/labor-system.ts#rollInjury` | source-verified |
| Injury removes availability | `workerAvailable` returns false when `injury !== undefined`; `collect` returns `WORKER_UNAVAILABLE` | `engine/labor.ts#workerAvailable`; `registry-livestock.ts#collectLivestock` | source-verified |
| A 2× 40-cow day is injury-immune | 5 h worked < 6 h threshold; a 3× day (7.5 h) is eligible | `engine/labor-system.ts#rollInjury` | source-verified |
| PPE stock | `ppeStatus(state).factor` feeds the injury rate; no PPE purchase gate on milking (not a machine operation) | `engine/labor-system.ts#rollInjury`; `engine/safety.ts` | source-verified |
| SCC gate | `sccApplied = herd.scc + (calibrationOverdue ? 120 : 0)`; `milkAndBlock` with `sccLimit: 400`; over-limit → `SCC_DUMPED`, bucket decremented, no lot | `registry-livestock.ts#collectLivestock`; `engine/dairy-operations.ts#milkAndBlock` | source-verified |
| Mastitis is a real outcome | Night mastitis from missed milkings (`mastitisRiskFromMissedMilking`) and bedding; raises SCC; `mastitis` lowers yield | `engine/livestock-tick.ts`; `engine/dairy-operations.ts#mastitisRiskFromMissedMilking` | source-verified |
| Bulk-tank temperature gate | persisted `herd.tankTempC` → `milkAndBlock` `TEMPERATURE` (4/9 °C ladder); caller `tankTempC` reported, never used | `registry-livestock.ts#collectLivestock`; `engine/dairy-operations.ts#tankDumpShare` | source-verified |
| Withdrawal enforced before market | `checkLivestockSaleAllowed` + `saleGateForHerd` → `WITHDRAWAL_BLOCKED` at collect; persist `antibioticScreenPositive` → `ANTIBIOTIC_SCREEN_POSITIVE` at collect and at sale | `registry-livestock.ts#collectLivestock`; `engine/food-safety.ts#herdWithdrawalActive` | source-verified |
| Sale-side gates agree | `milkOutletBlock` derives grade/temp/SCC/dump once from persisted state; `sell_product` and alternate outlets use it | `engine/dairy-operations.ts#milkOutletBlock`; `tools/livestock/registry-livestock-sales.ts` | source-verified |
| Residue violation rejects | `lotConsumptionBlock`/`residueTestOutcome` returns `RESIDUE_HOLD_ACTIVE`, 30,000c fine | `engine/food-safety.ts`; `tools/registry/markets.ts` | source-verified |

## Findings

- **MILK-08 (Medium):** the injury roll needs ≥6 h; a 2× parlour day cannot
  injure the milker. A 3× 40-cow day (7.5 h) can.
- **MILK-04 (Medium, adjacent):** the standing-duty `milking` care task is not
  specialty-gated and books hours at the 0.3 general-care floor.

## Stage verdict

**Functional** for health gates and volatility; the injury seam is inactive at
the published 2× load.
