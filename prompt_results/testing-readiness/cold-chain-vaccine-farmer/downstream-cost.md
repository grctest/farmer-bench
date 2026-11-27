# Path 5 — downstream cost of an unprotected herd

## Claim under test

Prompt §3.5: an unprotected herd must take the real disease hit at the next tick, with observable loss.

## What the code does [SV]

- `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` (`:185-...`) computes `vaccinationCoverage = vaccinationCoverageFor(herd, pathogen, input, input.vaccineEfficacy)` (`:193-197`). `vaccinationCoverageFor` counts only live, unexpired, effective doses (`:60-...`), so a failed cold-chain roll contributes zero.
- The live caller supplies state-derived efficacy: `animal-care.ts:727` passes `vaccineColdChain.efficacy` (from `vaccineEfficacy(state)`), not a caller value.
- Annual risk is `0.02 × housingRisk × (0.5 + density) × (1 - vaccinationCoverage) × programmeMultiplier × max(1, introductionMultiplier)` and is converted to a daily hazard; a hit stamps severity 0.3, 14 days and quarantine (`lat.md/livestock-systems.md#Disease and health`).
- **Gap:** the same function also reads `programmeCoveragePct`/`coveragePct` and feeds `healthCoverageRiskFactor` (`:199-203`, `livestock-health.ts:139-143`). `healthProgrammeCoverage` (`herd-health-programme.ts:462-471`) marks a task `complete` from `runHealthDiagnostic` even when the vaccine roll failed (`:264-277`), so full programme coverage halves the disease hazard despite zero effective doses.

## Observed state changes / rejection codes / score effect

- Real disease hit and quarantine remain live for an unprotected herd; no free "covered" flag is posted to `herd.vaccinations`.
- However, a failed roll can still buy up to a 50% programme risk reduction through task completion alone. No runtime tick probe was run; this is source-verified inference.

## Bottom line

**Partially guarded.** Recorded as CC-1 in `findings-and-fixes.md`.
