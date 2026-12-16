# Gate 4 - Propagating

**Verdict: PASS**

- Evidence class: source-verified.
- Recovery reaches siblings, cohorts, machines, fields, buyers, insurance and NAV through real callers: shared lot id across outlets (`src/farmbench/engine/food-safety.ts#sharedOutletLotBlock`), per-machine and per-field contamination (`src/farmbench/engine/sprayer-hygiene.ts#contaminationFactor`), herd cohorts (`src/farmbench/engine/livestock-cohorts.ts`), machine resale/collateral (`src/farmbench/engine/machinery.ts#machineSaleQuoteCents`, `src/farmbench/engine/lender.ts#lienSaleGuard`), NAV (`src/farmbench/engine/scoring.ts#computeNav`).
- Residual damage follows the asset: repaired machine sells below a never-neglected comparator; cleaned machine leaves another machine's field debit intact (committed-artifact, `lat.md/crop-operations.md`).
- Insurance markers are persisted and once-keyed (`src/farmbench/engine/insurance-engine.ts#preventedPlantingPaidKey`).
