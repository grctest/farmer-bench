# Stage 3: Acreage, deadlines and records

Verdict: **Pass** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `file_acreage_report` is a finance-domain tool; `get_programs` lists the three FSA deadlines | `src/farmbench/tools/registry/finance.ts:1923`; `observe.ts:1350-1367` |
| Reachable | Phase `M/A/E`; report is keyed by year and crop | `finance.ts:1923-2060` |
| Executed | Filing appends `acreage_report:<year>:<crop>:<acres>[:<day>]`; a non-current-year direct filing is rejected and re-filing keeps the earliest filed day | `src/farmbench/engine/programs.ts#acreageReportKey`; `finance.ts:1971-2060` |
| Effective | `fsaEligibility` rejects a missing or late report; `postFsaArcPlc` withholds and reports `ACREAGE_REPORT_LATE` | `programs.ts:342-347`; `:1532-1556` |
| Observable | Deadline rows name `file_acreage_report`; a late report yields a specific notice code | `observe.ts:1355-1360`; `programs.ts:1546-1552` |
| Settled | No cash moves at filing | `finance.ts:1923` |
| Repeatable | `complianceFiledDay` is crop-year scoped so a prior year cannot suppress the next | `src/farmbench/engine/compliance.ts#complianceFiledDay` |

## Trace and notes

- Spot tolerance is `FSA_ACREAGE_SPOT_TOLERANCE_PCT = 5` (`programs.ts:897`), consumed by `acreageSpotCheck` (`:1722-1770`) at payment time.
- Deadline enforcement is a withholding path with a coded notice, not a destructive failure: state, cash and the filed report survive.
- The day-137 check is enforced both at filing (`finance.ts:1971`) and at settlement (`programs.ts:344`).

Findings: none.
