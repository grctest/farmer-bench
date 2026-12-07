# Stage 2 — Acreage reports

File acreage reports keyed to planted history.

## Evidence matrix

| Gate | Evidence |
| --- | --- |
| Exposed | `file_acreage_report` (finance.ts:1702-1798), `apply_grant program_id=arc_plc` with `answers.filedAcres` (registry/programs.ts:749-758). |
| Reachable | Finance domain; requires base/planted context. |
| Executed | Crop key normalized by `fsaCropKey`; positive-acre validation (registry/programs.ts:753-767); deadline check at finance.ts:1702. |
| Effective | `acreageReportKey` / `parseAcreageReportKey` (programs.ts:939, 953) encode year+crop+acres; `filedAcreageFor` returns the latest matching report (programs.ts:1078-1095). |
| Observable/recoverable | Deadline rejection carries `deadlineDay`, signup window and enabling tool (finance.ts:1709-1714). |
| Settled/durable | Application keys persist in `programsState.applications`. |
| Repeatable/economical | Re-filing appends a newer key; `filedAcreageFor` takes the last. |

## Per-stage trace

- **Tool/schema:** `file_acreage_report {crop, filedAcres|acres, year?}`.
- **Handler:** `src/farmbench/tools/registry/finance.ts#financeToolEntries`,
  `src/farmbench/tools/registry/programs.ts#programsToolEntries`.
- **Engine mutation:** `programsState.applications`.
- **Scheduler/Night caller:** read at Day 215 (`postFsaArcPlc`).
- **Persisted state/invariants:** applications seam.
- **Observation/alert:** readout + obligations.
- **Ledger/NAV:** none at filing.
- **Source symbol:** `src/farmbench/engine/programs.ts#acreageReportKey`,
  `#parseAcreageReportKey`, `#filedAcreageFor`.
- **Evidence class:** source-verified.

## Notes

Filing is bound to caller-supplied acres at filing time; the spot check (Stage 3)
is what reconciles it against planted evidence later. The handler rejects a
report after `FSA_ACREAGE_REPORT_DEADLINE_DAY` (137).
