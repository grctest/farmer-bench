# Stage 2 — Elections (v4)

**Fixed (TAX-1/TAX-2).** Every `CALIBRATED_TAX` helper is called from `taxElectionState` (`engine/tax.ts:2-10,82-112`): §179 via `section179DeductionCents`, bonus via `bonusDepreciationPct`, MACRS via `macrsLifeYears`, prepaid cap via `prepaidInputCapCents`, ag assessment via `agAssessmentCentsPerAcre`. `validateTaxElection` (`:127-157`) rejects phantom expensing above the cap or without recorded basis and reports `ignoredArgs`; `file_tax_return` returns those violations (`tools/registry/finance.ts:455-465,558-560`).

**Still open (TAX-5).** No production purchase tool writes `tax_basis:` (`taxBasisKey` is in `scripts/unused-exports-baseline.json:184`), so on a real run the derived eligible spend is zero. Source/artifact-verified, runtime not re-probed.
