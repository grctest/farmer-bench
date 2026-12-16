# Verification and limits — crop insurance policy

## Checked

- `src/farmbench/engine/insurance-engine.ts` (`createInsurancePolicy`, `indemnityCents`, `indemnityCentsFromPolicy`, `preventedPlantingCents`, `preventedPlantingCentsForCrop`, `policyDeadlineDay`, `settleDuePreventedPlanting`, `insuranceSubsidyCents`, `INSURANCE_APPEAL_POLICY`), `src/farmbench/engine/finance/insurance-night.ts`, `src/farmbench/engine/calibrated-finance.ts#RMA_DEADLINES`, `src/farmbench/tools/registry/insurance.ts`.
- No source, tests, catalogs, configuration or `lat.md/` were modified; only this output folder was written.

## Not run

- No `bun test`, check chain, model provider or dispatcher probe (no operator authorization). Runtime **not re-probed**. Persona record for a future probe: seed `1`, default ruleset, standard opening scenario, 365-day horizon.

## Evidence classes

| Class | Used |
|---|---|
| source-verified | All stage claims and findings |
| committed-artifact | none |
| runtime-probed | none |
| historical | Prompt caveats CI-01..CI-04 (cross-checked only) |

## Confidence

High on the structural claims; low on CI-A/CI-B impact (small cents, depends on play); no economic conclusion.
