# Stage 4 — Filings

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope
`file_report`, `get_nmp_status`, `get_mmp_status`, `get_upcoming_obligations`; requirement discovery, current-clock filing, lateness penalties, annual revisions, MMP sweeps, once-only Night charges.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | compliance/filing tools registered once. | source-verified |
| Reachable | requirement discovery from state. | source-verified |
| Executed | `evaluateComplianceFiling` + Night sweeps run. | source-verified |
| Effective | penalties posted once; status reflects filings. | source-verified |
| Observable/recoverable | late/missing codes specific. | source-verified |
| Settled/durable | `sweepComplianceFilings`, `sweepMmpDeadlines`. | source-verified |
| Repeatable/economical | duplicate-year guarded. | source-verified |

## Complete trace
- **Tool/action and schema:** `file_report`, `get_nmp_status`, `get_mmp_status`, `get_upcoming_obligations`.
- **Handler:** `tools/registry/compliance.ts#complianceToolEntries`.
- **Engine mutation:** `compliance-system.ts#evaluateComplianceFiling`.
- **Scheduler/Night caller:** `compliance.ts#sweepComplianceFilings` / `#auditComplianceFilings` / `#sweepMmpDeadlines`.
- **Persisted state/invariants:** compliance state invariants bound filings.
- **Observation/alert:** deadlines in obligations observation.
- **Ledger/NAV:** penalty posted once.
- Exact symbols: src/farmbench/tools/registry/compliance.ts#complianceToolEntries; src/farmbench/engine/compliance-system.ts#evaluateComplianceFiling; src/farmbench/engine/compliance.ts#sweepComplianceFilings / #auditComplianceFilings / #sweepMmpDeadlines.

## Positive path
File a report before its deadline; assert no penalty.

## Negative / guard path
Miss a deadline; assert one lateness charge and a surfaced notice.

## Findings raised in this stage
None.

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
