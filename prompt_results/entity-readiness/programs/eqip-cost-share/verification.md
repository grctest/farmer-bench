# Verification - `eqip`

## Fixed evidence setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365
days. No dispatcher probe, test run or provider.

## Commands / queries used

`rg` unavailable; the built-in content-search tool and direct reads were used. Patterns:
`COST_SHARE_DEFINITIONS`, `evaluateExtendedProgram`, `allocateExtendedPrograms`,
`CALIBRATED_PROGRAMS|eqip`, `grantReceiptsNight|grant_payment`,
`programStackingAllowed|programStackingConflict`.

Reads: `src/farmbench/engine/programs.ts:1-140,470-696`,
`src/farmbench/tools/registry/programs.ts:40-163,260-695,944-1009,1288-1436`,
`src/farmbench/engine/calibrated-finance.ts:330-425`,
`src/farmbench/engine/finance/transfers-night.ts:215-290`.

## Verified

- The eqip definition, preapproval record, conservation gate, `eqip:crp` conflict and pool
  cap are live (`programs.ts:134-149`, `:506-695`, `:944-1009`).
- Payment posts to a receivable and settles once in `grantReceiptsNight`
  (`transfers-night.ts:224-287`).
- The per-acre rate is the calibrated band midpoint (`calibrated-finance.ts:371-376`).
- The payment lag is the band minimum, not the midpoint (`programs.ts:141` vs
  `calibrated-finance.ts:339-344`).

## Not verified

- Whether a fixed-seed 365-day run reaches preapproval, application and settlement
  (runtime not re-probed).
- Full pool exhaustion across multiple applications (second application is blocked).
- Generated provider-schema parity (full check chain not run).

## Evidence-class summary

| Class | Count of material claims |
| --- | --- |
| source-verified | all stage gates and findings |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

## Enhancement pass

- **Re-verified against current source**: every EQ finding was re-derived from
  `tools/registry/programs.ts` (definition, apply_grant, preapproval, stacking),
  `engine/programs.ts` (`programStackingConflict`, `evaluateExtendedProgram`,
  `extendedProgramPaymentCents`, `allocateExtendedPrograms`),
  `engine/calibrated-finance.ts` and `engine/finance/transfers-night.ts`.
- **Could not be re-verified**: runtime reachability of preapproval -> application ->
  settlement (no probe; fixed setup seed 42, current ruleset, "standard diversified
  farm", 365 days), and full pool exhaustion.
- **Queries used**: `programStackingAllowed`, `allocateExtendedPrograms|eqipReimbursementLagDays|eqipCoverCropRateCentsPerAcre`,
  `cashCents|Math.min` in `tools/registry/programs.ts`, plus direct reads of the cited
  ranges.
- **Evidence-class summary**: source-verified - all re-checked and new findings;
  committed-artifact - 0; runtime-probed - 0; historical - 0.
- **Dispositions**: 6 confirmed, 1 corrected, 0 invalidated, 2 new (NEW-01, NEW-02).
- **Enhanced counts**: 0 Critical, 2 High, 3 Medium, 4 Low (9 findings).
