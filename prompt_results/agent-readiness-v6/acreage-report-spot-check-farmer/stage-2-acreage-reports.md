# Stage 2: acreage reports

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| file_acreage_report | file_acreage_report | programs.ts/finance.ts groups; crop/commodity, filedAcres/acres, year aliases | `acreageReportKey`/`parseAcreageReportKey` | n/a | applications seam | result carries key | n/a | programsToolEntries, programs.ts:714 | source-verified |
| Positive-acre and idempotency | file_acreage_report | Reuses key per crop/year | Re-filing replaces the prior value | n/a | no duplicate key | code on bad acres | n/a | programs.ts:814 | source-verified |
| apply_grant filedAcres path | apply_grant program_id=arc_plc | programs.ts registry | `answers.filedAcres` recorded alongside election | n/a | same applications seam | deadline code | n/a | registry/programs.ts:590-620 | source-verified |
| Deadline enforcement | file_acreage_report, apply_grant | Acreage report due day 137 | `FSA_ACREAGE_REPORT_DEADLINE_DAY` used by `acreageReportTimely` | Night `postFsaArcPlc` | withholding notice | n/a | payment withheld | programs.ts:121,1245 | source-verified |

## Complete source trace

Acreage reports are keyed by crop/year and re-filing is idempotent; `apply_grant` can record the same filed acreage through `answers.filedAcres`. The handler validates positive acres and the published day-137 deadline is enforced at payment via `acreageReportTimely`. There is no immediate state-derived verdict at filing time (A-03); the preview is available only through `get_fsa_payment`.

## Stage findings

- A-03: no preview verdict on the filing tool.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
