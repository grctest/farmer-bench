# Stage 6 - Documents and programs

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `close_program_documents` and program status tools registered |
| Reachable | Pass - M/A/E |
| Executed | Pass (source) - requires persisted current-year acreage report |
| Effective | Pass (source) - closure clears obligations |
| Observable/recoverable | Pass - missing evidence names the tool |
| Settled/durable | Pass (source) |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Closure requires persisted acreage report | `src/farmbench/engine/programs.ts#programDocumentClosure` | SV |
| Acreage reports are keyed | `#acreageReportKey` | SV |
| Spot checks use a published tolerance | `#acreageSpotCheck`, `#FSA_ACREAGE_SPOT_TOLERANCE_PCT` | SV |
| Registration rejects non-current-year filings | `src/farmbench/tools/registry/finance.ts#financeToolEntries` | SV |

## Trace

- Tool: `close_program_documents`.
- Availability: M/A/E, filed report.
- Handler mutation: application markers.
- Night: FSA payment eligibility reads.
- Persisted state: applications.
- Observation: program status.
- Ledger/NAV: payment only through Night.
- Rejection/recovery: file the report first.

## Notes

Caller-supplied document names alone cannot attest a filing.
