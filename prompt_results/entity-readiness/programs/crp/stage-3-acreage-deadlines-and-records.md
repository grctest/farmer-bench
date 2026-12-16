# Stage 3: Acreage, deadlines and records

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `file_acreage_report` registered; `get_programs` publishes the day-137 and rental deadlines | `finance.ts:1923`; `observe.ts:1350-1385` |
| Reachable | Any timely current-year acreage report satisfies the enrollment precondition | `leases.ts:2171-2191` |
| Executed | Missing/late report refuses enrollment with `MISSING_ACREAGE_REPORT` and `enablingTool: file_acreage_report` | `leases.ts:2180-2191` |
| Effective | `FSA_ACREAGE_SPOT_TOLERANCE_PCT = 5` applies to ARC/PLC settlement, not to CRP rental | `programs.ts:897` |
| Observable | Deadline rows name `file_acreage_report`; refusal names the enabling tool | `observe.ts:1355-1360`; `leases.ts:2188` |
| Settled | No cash moves | `leases.ts:2125` |
| Repeatable | Report is year-scoped | `programs.ts#filedAcreageFor` |

## Trace and notes

- The report check is not parcel-scoped: any current-year report for any crop unlocks CRP enrollment (`leases.ts:2171-2179`). That is weaker than the per-crop evidence ARC/PLC uses.
- The spot-check tolerance is not applied on the CRP path; CRP has no filed-versus-planted check before rental.
- Missed-deadline path is non-destructive: the refusal returns the unchanged state.
- Rental deadline is disclosed for enrolled state only; a not-yet-enrolled agent sees no CRP deadline row.

Findings: F-04 (Low).
