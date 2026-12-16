# Stage 4 - Review windows

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `file_lender_package`, `get_lender_status` registered |
| Reachable | Pass - M/A/E |
| Executed | Pass (source) - package status reads recognized documents |
| Effective | Pass (source) - incomplete package applies 0.8 limit and spread penalty |
| Observable/recoverable | Pass - gaps listed with tools |
| Settled/durable | Pass (source) - rollover at day 275 |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Package completeness | `src/farmbench/engine/lender.ts#lenderPackageStatus` | SV |
| Review window bounds | `#lenderReviewWindowOpen`, `#REVIEW_WINDOW_OPEN_DAY`, `#REVIEW_WINDOW_CLOSE_DAY` | SV |
| Operating line due day 275 | `#OPERATING_LINE_DUE_DAY` | SV |
| Rollover logic | `#operatingLineRollover`, `#rolloverOperatingLine` | SV |
| Interest accrual | `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight` | SV |
| Duplicate filing is idempotent | `file_lender_package` handler (`finance-credit.ts:602`) | SV |

## Trace

- Tool: file package.
- Availability: M/A/E, documents.
- Handler mutation: package markers.
- Night: rollover and interest.
- Persisted state: application markers.
- Observation: status.
- Ledger/NAV: rate effects.
- Rejection/recovery: missing document named.

## Notes

Boundaries: day 1 open, day 30 close, day 275 due/second window, day 306 covenant check.
