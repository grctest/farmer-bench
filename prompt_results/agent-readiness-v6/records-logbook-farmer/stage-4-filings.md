# Stage 4: Filings — records-logbook farmer

## Stage verdict

Fully functional at the technical layer (source-verified; runtime not re-probed).

## Scope

`file_report`, `get_nmp_status`, `get_mmp_status`, `get_upcoming_obligations`; requirement discovery, current-clock filing, lateness penalties, annual revisions, MMP deadline sweeps and once-only Night charges.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `tools/registry/compliance.ts#complianceToolEntries` (file_report, nmp/mmp status), `finance.ts` obligations | source-verified |
| Provider schema / fallback | Report ids, plan ids and year keys registered | source-verified |
| Dispatcher validation | `evaluateComplianceFiling` validates requirement against catalog and clock | source-verified |
| Handler | `engine/compliance-system.ts#evaluateComplianceFiling`; `engine/compliance.ts#sweepComplianceFilings`, `#auditComplianceFilings`, `#sweepMmpDeadlines` | source-verified |
| Engine mutation | Filing markers written once per year; late fees posted through ledger | source-verified |
| Scheduler / Night caller | `engine/finance/lending-night.ts` calls all three compliance sweeps | source-verified |
| Persisted state / invariants | Annual markers prevent duplicate-year charges | source-verified |
| Observation / alert | `get_upcoming_obligations` publishes due dates and enabling tools | source-verified |
| Ledger / NAV / scoring | Penalties post once at Night; cash/debt settle into NAV | source-verified |

## Positive path

A filed NMP/MMP inside its window satisfies the requirement and suppresses the Night penalty; late filing posts a bounded charge once.

## Negative / guard path

Missing requirement → specific rejection with due-day info; re-filing the same year is a no-op.

## Exact source citations

- `src/farmbench/tools/registry/compliance.ts#complianceToolEntries`
- `src/farmbench/engine/compliance-system.ts#evaluateComplianceFiling`
- `src/farmbench/engine/compliance.ts#sweepComplianceFilings`, `#auditComplianceFilings`, `#sweepMmpDeadlines`
- `src/farmbench/engine/finance/lending-night.ts`

## Evidence labels

**source-verified**; no runtime probe.

## Stage-specific findings

No source-verified defect at this stage; the Night caller and once-only markers are present.
