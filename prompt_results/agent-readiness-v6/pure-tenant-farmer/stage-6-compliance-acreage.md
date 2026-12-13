# Stage 6 - Compliance and acreage

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

Tools: `file_acreage_report`, `apply_grant`, `close_program_documents`,
`get_fsa_payment`.

## Evidence matrix

| Gate | Result | Detail | Source symbol | Evidence |
| --- | --- | --- | --- | --- |
| Exposed | Pass | all four registered once in `finance.ts` / `programs.ts` | `tools/registry/finance.ts:1704,1810`; `programs.ts:503,1818` | source-verified |
| Reachable | Pass | acreage report requires a crop key, positive acres, the current crop year and day <= 137 (`DEADLINE_PASSED` with the full deadline context) | `finance.ts:1810-1860`; `FSA_ACREAGE_REPORT_DEADLINE_DAY` | source-verified |
| Effective | Pass | the report is keyed by crop-year/crop/filed acres and is idempotent for an identical re-file (`ALREADY_FILED`), replacing a changed one; it also writes the compliance marker | `finance.ts:1860-1985`; `engine/programs.ts#acreageReportKey` | source-verified |
| Effective | Pass | grants require the filed acreage report and active insurance for disaster programs (`DISASTER_PREREQUISITE_MISSING`) and enforce the published signup window | `programs.ts:503-...` | source-verified |
| Effective | Pass | spot checks compare filed acres against planted acres derived from standing crops, field history or base acres, with a 5% tolerance; a mismatch publishes `FSA_SPOT_CHECK_CODE` and can block payment | `engine/fsa.ts:100-140`; `engine/programs.ts#acreageSpotCheck` (1721-1769) | source-verified |
| Effective | Pass | `get_fsa_payment` readout uses the same state-backed evidence as the day-215 settlement (election, documents, benchmark validation, AGI/base/conservation eligibility) | `engine/fsa.ts#fsaPaymentReadout` (59-140) | source-verified |
| Settled | Pass | FSA payment settles once per program year with the calibrated reference price and sequestration, and the signup window targets the next crop year | `engine/fsa.ts`; `programs.ts#fsaElectionDayFor` | source-verified |
| Observable | Pass | spot check, eligibility reasons, filed vs planted acres and payment are all returned | `finance.ts:1770-1800` | source-verified |
| Recoverable | Pass | deadline and prerequisite refusals name the context and the enabling tools | `finance.ts:1820-1850`; `programs.ts:503-...` | source-verified |

## Notes

- Acreage evidence is state-derived; a caller cannot pass planted acres.
- Nothing was executed.
