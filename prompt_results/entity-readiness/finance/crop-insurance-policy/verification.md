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

## Enhancement pass

Re-derived every CI finding from current source. Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days; **runtime not re-probed** (no bun test, harness, provider or lat CLI was run).

- CI-F1 confirmed: `insurance-engine.ts:264-292` / `insurance-night.ts:155-168` still add harvestLog and standing acres without a field-id set.
- CI-F2 confirmed: `cropPolicyActiveFor` still requires `day <= premiumDueDay` (`insurance-engine.ts:40`) while the covenant check starts on day 306 (`lender.ts:972-979`); wired at `lender.ts:956`.
- CI-F3 confirmed: fallback 15/137/200 (`insurance-engine.ts:197-201`) vs live RMA 74/196/227/344 (`calibrated-finance.ts:216-221`).
- CI-F4 confirmed: `INSURANCE_ADJUSTER_SERVICE.standingNeutral` is true (`insurance-engine.ts:76`).
- CI-F5 confirmed: a not-ready claim still stamps `settledYear` with zero cents (`insurance-night.ts:316-339`).
- NEW-01 (Medium): `policy.fields` is persisted (`insurance-engine.ts:107`) but never read by the indemnity loops or the fraud test (`:264-292`, `insurance-night.ts:155-192`).

Not settled from source: whether harvestLog and field cropStand actually overlap in a live run (CI-F1 impact), runtime 365-day settlement, second-year persistence and seed-42 economics. Queries used: `insurance_maintained|cropPolicyActiveFor`, `insuranceAppealDecision|appeal_insurance_denial`, `policy.fields`, plus direct reads of `insurance-engine.ts`, `insurance-night.ts`, `lender.ts`.

Evidence-class summary for the enhancement pass: source-verified 6 dispositions (5 confirmed, 1 new); committed-artifact 0; runtime-probed 0; historical 0.
