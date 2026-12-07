# Crop insurance policy — verification

## Fixed setup
- Seed **42**, current ruleset, opening scenario **"standard diversified farm"**, horizon **365 days**. Runtime **not re-probed**.

## Verified (source-verified)
- Live enrollment deadlines are `RMA_DEADLINES` 74/196/227/344 (`calibrated-finance.ts:216-221`), passed by `enroll_insurance` (`tools/registry/insurance.ts:314`); the 15/137/200 values are only a fallback (`insurance-engine.ts:197-201`).
- Enrollment validates deadline, coverage level, crop, insured acres and unique policy id, and ignores caller APH/price/premium-rate/subsidy (`insurance.ts:233-328`).
- Premium billing is once per coverage year (`premiumBilledYearIndex`) and posts the farmer-paid share (`insurance-night.ts:66-126`).
- Year-end settlement computes shortfall indemnity, runs the fraud audit, blocks cancelled/void/not-ready claims, and stamps `settledYear` (`insurance-night.ts:131-376`).
- Fraud fine books cash + accounts payable remainder (the prompt's CI-02 is not reproduced): `insurance-night.ts:195-234`.
- Prevented-planting settlement dedupes per policy/event/year (`insurance-engine.ts:416-550`).
- `cropPolicyActiveFor` requires `day <= premiumDueDay` (`insurance-engine.ts:36-41`).

## Not verified
- Whether harvestLog and field cropStand actually overlap (CI-F1 impact unproven).
- `covenantInputsFromState`'s exact use of `insurance_maintained` was not read line by line (CI-F2 impact inferred from the helper contract).
- Runtime 365-day settlement, second-year persistence, and seed-42 economics.
- `availableToolsForState` gating.

## Queries / reads used
- `grep "settleDuePreventedPlanting|preventedPlantingPaidKey|optionNightMark|optionMarginCallCents"`
- `grep "RMA_DEADLINES|salesClosingDay|acreageReportDay|premiumDueDay|dec10CutoffDay"` in `calibrated-finance.ts`
- Reads of `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/information-programs.md`, `engine/insurance-engine.ts`, `engine/finance/insurance-night.ts`, `tools/registry/insurance.ts`.

## Evidence-class summary
- source-verified: all findings and stage claims.
- committed-artifact: none.
- runtime-probed: none.
- historical: none relied upon.
