# Stage 2: acreage reports

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| `file_acreage_report` accepts crop/acres/year aliases | `file_acreage_report` | registered in finance registry | `programs.ts` writes keyed report | n/a | applications seam | n/a | n/a | finance.ts:1280-1352 | source-verified |
| `apply_grant arc_plc` can record answers.filedAcres | `apply_grant` | registered in programs registry | writes filed acres | n/a | applications seam | n/a | n/a | programs.ts:623-740 | source-verified |
| Positive-acre validation and idempotent re-filing | `file_acreage_report` | validates >0 finite | same value no-ops | n/a | replacement key | n/a | n/a | finance.ts:1306-1346 | source-verified |
| Deadline and caller-supplied acres | `file_acreage_report` | day-137 deadline enforced | stored without state check | n/a | no program invariant | no preview | n/a | A-02, A-03 | source-verified |

## Complete source trace

`file_acreage_report` normalizes crop aliases, validates positive finite acres, enforces `FSA_ACREAGE_REPORT_DEADLINE_DAY`, and is idempotent for an unchanged value; `apply_grant arc_plc` can also record `answers.filedAcres`. The filed value is stored keyed by crop/year without a state-derived check at filing (A-03), and no program-state invariant validates the key (A-02).

## Stage findings

- A-03: filed acres are caller-supplied until payment-day check.
- A-02: no program-state invariant.

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
