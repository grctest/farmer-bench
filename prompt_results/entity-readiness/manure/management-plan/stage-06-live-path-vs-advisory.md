# Stage 6 - Live path versus advisory

## Verdict: fully functional

`manureManagementStatus` returns `mmp_required`/`safo_exempt` with filing and
annual-update status, and `mmpCadenceStatus` is a live authority used inside it.

## Evidence matrix

| Symbol | Callers | Status | Source | Evidence |
| --- | --- | --- | --- | --- |
| `manureManagementStatus` | `get_mmp_status`, `fileManureManagementPlan`, `applyManure` | live | `registry/compliance.ts:720-741,76`; `registry/manure.ts:328` | source-verified |
| `mmpCadenceStatus` | `manureManagementStatus` | live (internal) | `manure-management.ts:160-188,277` | source-verified |
| `mmpCadenceWindow` | status, filing, sweep, mmpCadenceView | live | `manure-management.ts:106-150` | source-verified |
| `mmpCadenceView` | `manureAlerts`, `observe.ts`, status tool | live | `manure-storage.ts:1233` | source-verified |
| `mmpOverduePenaltyCents` | none | dead wrapper | `manure-storage.ts:1296-1301` | source-verified |

## Trace

- `classification` is exactly `mmp_required`/`safo_exempt`
  (`manure-management.ts:285`), and `annualUpdateStatus` is one of
  `not_required`/`initial_filing_required`/`date_unavailable`/`due`/`current`.
- `mmpCadenceStatus` reports P-Index due, soil-test due, samples required,
  anniversary month due and retention years.
- `mmpOverduePenaltyCents` is an uncalled wrapper (recorded in MP-03).
