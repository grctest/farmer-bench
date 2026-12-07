# Stage 6: Compliance and acreage

Fixed setup: seed 42, `realism_v1`, standard diversified farm opening, 365-day horizon. Runtime: **not re-probed**.

Goal: acreage filings, program eligibility, spot checks and FSA payment settlement keyed to real planted history.

## Evidence matrix

| Gate | Public surface | Source symbol (file:line) | Evidence | Status |
| --- | --- | --- | --- | --- |
| Exposed | `file_acreage_report` | `finance.ts:1655` | source-verified | pass |
| Exposed | `apply_grant` | `programs.ts:260` | source-verified | pass |
| Exposed | `close_program_documents` | `programs.ts:1291` | source-verified | pass |
| Exposed | `get_fsa_payment` | `finance.ts:1549` | source-verified | pass |
| Effective | report key | `acreageReportKey` (`programs.ts:939`) used at `finance.ts:1752,1775` | source-verified | pass |
| Effective | spot check | `acreageSpotCheck` (`programs.ts:1675`) used at `fsa.ts:117` | source-verified | pass |

## Per-stage trace

- **Tool/schema:** `file_acreage_report` takes crop-year/crop/filed-acre fields; the key is built by `acreageReportKey` (`finance.ts:1752`).
- **Registration/availability:** program tools are in the programs/finance domains with phase gates.
- **Handler:** `get_fsa_payment` (`finance.ts:1549`) surfaces the computed payment; `programs.ts:898` builds the same acreage key.
- **Engine mutation:** spot checks compare filed acres against planted history (`programs.ts:1538`, `fsa.ts:115-117`).
- **Scheduler/Night caller:** FSA election day is engine-derived (`fsaElectionDayFor`, `programs.ts`).
- **Persisted state/invariants:** applications/funds are persisted under `programsState`; bookkeeping prefixes are excluded from stacking checks (`leases.ts:89-105`).
- **Observation/alert:** compliance penalties and audits are recorded as application markers (`leases.ts:94-95`).
- **Ledger/NAV:** payments post to cash; liens are visible to sale guards (`lender.ts`).
- **Source symbol:** `acreageReportKey` (`programs.ts:939`), `acreageSpotCheck` (`programs.ts:1675`).
- **Evidence class:** source-verified.

## Result

Acreage keys and spot checks are engine-derived from planted history, not caller labels. No defect found in the traced scope. Not re-probed at runtime.
