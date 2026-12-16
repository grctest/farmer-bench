# Stage 4 - Filings

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `file_report`, `get_nmp_status`, `get_mmp_status`, `get_upcoming_obligations` registered |
| Reachable | Pass - M/A/E |
| Executed | Pass (source) - requirement rows come from persisted engine records |
| Effective | Pass (source) - penalties and caps apply |
| Observable/recoverable | Pass - each row names its enabling tool |
| Settled/durable | Pass (source) - once per year |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Eight compliance obligations with due days and caps | `src/farmbench/engine/compliance-system.ts#COMPLIANCE_FILING_REQUIREMENTS`, `#compliancePenaltyCents` | SV |
| Night sweep applies penalties | `src/farmbench/engine/compliance.ts#sweepComplianceFilings` | SV |
| Annual audit | `#auditComplianceFilings` | SV |
| MMP deadlines and 10% cap 45,000 | `#sweepMmpDeadlines`, `#MMP_LATE_PENALTY_PCT`, `#MMP_LATE_PENALTY_CAP_CENTS` | SV |
| Requirements are derived from records | `#complianceRequirements` | SV |
| Acreage evidence is year-scoped | `#complianceFiledDay`, `#complianceFiledKey` | SV |

## Trace

- Tools: filings and status.
- Availability: M/A/E; evidence prerequisites.
- Handler mutation: applications markers, cash/penalties.
- Night: sweep.
- Persisted state: applications.
- Observation: requirement rows.
- Ledger/NAV: penalties and fees.
- Rejection/recovery: missing document names the next tool.

## Notes

A prior-year report cannot suppress the next year's obligation.
