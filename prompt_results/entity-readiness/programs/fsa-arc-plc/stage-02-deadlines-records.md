# Stage 3: Acreage, deadlines and records

Enrolment day, acreage-report day, payment day and the 5% spot tolerance must be enforced through real tools with a specific non-destructive missed-deadline path.

## Evidence matrix

| Trace item | Value | Source symbol | Evidence |
|---|---|---|---|
| Enrolment deadline constant | `FSA_ENROLMENT_DEADLINE_DAY = FSA_DEADLINE_BASIS_DAY` (=30) | `src/farmbench/engine/programs.ts:123`; `engine/calibrated-finance.ts:323` | source-verified |
| Dynamic election deadline | `fsaElectionDeadlineFor(day)` -> day 345 inside Sep 16-Dec 11 signup, else day 30 | `engine/calibrated-finance.ts:289-332` | source-verified |
| Acreage report deadline | `FSA_ACREAGE_REPORT_DEADLINE_DAY = 137` | `src/farmbench/engine/programs.ts:125` | source-verified |
| Payment day | `FSA_PAYMENT_DAY = 215` | `src/farmbench/engine/programs.ts:127` | source-verified |
| Spot tolerance | `FSA_ACREAGE_SPOT_TOLERANCE_PCT = 5` | `src/farmbench/engine/programs.ts:899`, used `1541`, `1684` | source-verified |
| Acreage tool | `file_acreage_report` (`domain: finance`) | `src/farmbench/tools/registry/finance.ts:1655` | source-verified |
| Report key | `acreageReportKey` / `parseAcreageReportKey` | `src/farmbench/engine/programs.ts:1078-1095` | source-verified |
| Missed-deadline path | `DEADLINE_PASSED` with `reason: ACREAGE_REPORT_LATE` (state unchanged) | `src/farmbench/tools/registry/programs.ts:849-863` | source-verified |
| Night late-report handling | withholds and emits `ACREAGE_REPORT_LATE` notice | `src/farmbench/engine/programs.ts:1509-1535` | source-verified |
| Doc closure tool | `close_program_documents` (`domain: finance`, `M/A/E`) | `src/farmbench/tools/registry/programs.ts:1291-1296` | source-verified |
| Closure requires real report | `hasCurrentYearAcreageReport` filter | `src/farmbench/tools/registry/programs.ts:1346-1356`, `1378-1381` | source-verified |

## Trace
`file_acreage_report` records `acreage_report:<year>:<crop>:<acres>:<day>` plus `fsa_acreage_day` and a compliance marker. Re-filing retains the earliest persisted filing day (`registry/finance.ts` re-file path; `programs.ts:865-873`). Elections after day 137 without a prior filed report return `DEADLINE_PASSED` non-destructively (`registry/programs.ts:849-863`). `close_program_documents` resolves the document closure and records `program_docs_closed:<programId>` only when every required document is on file and a current-year acreage report exists (`registry/programs.ts:1346-1414`).

At Night on day 215, `postFsaArcPlc` withholds with `ACREAGE_REPORT_LATE` when the report was late (`programs.ts:1509-1528`) and with `FSA_DOCUMENTS_INCOMPLETE` when closure is missing (`1560-1576`).

## Gate classification
- Exposed/Reachable/Executed: **pass** (`file_acreage_report`, `close_program_documents` are real, phase-legal tools).
- Observable/recoverable: **pass** - rejection codes are specific (`DEADLINE_PASSED`, `ACREAGE_REPORT_LATE`, `FSA_DOCUMENTS_INCOMPLETE`) and non-destructive (state returned unchanged or notice only).
- Note: the published `get_programs` acreage deadline is the fixed day 137 while the election deadline is dynamic (`observe.ts:1350-1356`); this is consistent but easy to confuse.
