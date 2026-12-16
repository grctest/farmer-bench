# Stage 6 - Compliance and acreage

Verdict: **Fully functional**.

Goal: acreage filings, grants, program document closure and FSA payment reads use crop-year/crop/filed-acre keys, deadlines, spot checks against planted history, stacking rules and settled payments.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Acreage filing | `file_acreage_report` (`financeToolEntries`), `acreageReportKey` (`src/farmbench/engine/programs.ts`), day-137 cutoff in `postFsaArcPlc`, crop-year-scoped via `complianceFiledDay` | source-verified |
| Spot check | `acreageSpotCheck` against `FSA_ACREAGE_SPOT_TOLERANCE_PCT`; a failed check posts nothing and keeps one notice | source-verified |
| Program stacking | `programStackingConflict` (`programs.ts`) enforces exclusivity; FSA election per crop | source-verified |
| Payment | `get_fsa_payment` is a read-only valuation (`fsaReceivableValuation`); actual settlement is Night (`crpRentalNight`, `postFsaArcPlc`) once per year | source-verified |
| Grants | `apply_grant` -> `evaluateExtendedProgram`, conservation noncompliance and prerequisites from state | source-verified |
| Close documents | `close_program_documents` requires a persisted current-year acreage report | source-verified |

## Gate Results

All applicable gates pass: eligibility is state-derived (`fsaEligibilityForState`) and a caller-named document cannot self-attest.

No findings at this stage.
