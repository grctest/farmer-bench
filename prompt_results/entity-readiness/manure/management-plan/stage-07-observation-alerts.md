# Stage 7 - Observation and alerts

## Verdict: partially functional

The MMP readiness observation and the overdue alert disclose cadence and
penalty, but the alert clears once the penalty is posted while the fee remains
unpaid.

## Evidence matrix

| Surface | Payload | Enabling tool | Source | Evidence |
| --- | --- | --- | --- | --- |
| `observe.ts` manure readiness | `planFiled`, `annualUpdateDue`, `annualUpdateOverdue`, `overduePenaltyCents`, record count | `get_mmp_status` | `observe.ts:2823-2863` | source-verified |
| `manure:mmp_overdue` alert | overdue years + penalty | `file_report` | `manure-storage.ts:1180-1189` | source-verified |
| `MMP_ANNUAL_UPDATE_LATE` notice | penalty per year | `file_report` | `observe-alerts.ts:3359` | source-verified |
| `manage_manure action:status` | `mmpCadence` view | n/a | `registry/manure-storage.ts:166` | source-verified |

## Trace

- `mmpCadenceView` excludes a due year once `mmp_penalized:<year>` is present
  (`manure-storage.ts:1277`), so after the Night penalty the alert disappears
  even though `lastAnnualFeePaidYearIndex` is unchanged -> MP-03.
- `get_mmp_status` explicitly reports `externalSubmission: 'not_performed'` and
  `filingWorkflow: 'simulation_recorded_unverified'`, so the agent is told the
  filing is simulated.
