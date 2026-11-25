# Stage 4: Filings — records-logbook-farmer

## Stage verdict

Partially functional (deadline/penalty mechanics source-verified; runtime not re-probed)

## Scope

`file_report`, `get_nmp_status`, `get_mmp_status`, `get_upcoming_obligations`: requirement discovery, current-clock filing, late penalties, annual revisions, MMP sweeps and once-only Night charges.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `file_report` (`finance`/`compliance`), `get_nmp_status`, `get_mmp_status`, `get_upcoming_obligations` — registered entries | source-verified |
| Provider schema / fallback / aliases | Handlers read `reportId`/`yearIndex`/`horizonDays`; aliases mirrored at dispatch | source-verified |
| Dispatcher validation | Dispatcher phase/validation; recognized requirements validated by `evaluateComplianceFiling` | source-verified |
| Handler | `compliance-system.ts#evaluateComplianceFiling` and `compliance.ts#sweepComplianceFilings#sweepMmpDeadlines#auditComplianceFilings` | source-verified |
| Engine mutation | Late filing posts a bounded `filingPenaltyCents`/MMP late penalty once; `recordViolation` writes the breach | source-verified |
| Scheduler / Night caller | Penalty sweeps run in `settlementSweepsNight`; annual audit runs on `FILING_AUDIT_DAY` | source-verified |
| Persisted state / invariants | Filing markers and violation records bounded; `assertStateInvariants` checks ids | source-verified |
| Observation / alert | Deadlines and overdue notices surface in `buildObservation` with enabling tools | source-verified |
| Ledger / NAV / scoring | Penalties post `fines`/`cash` once and enter `computeNav` liabilities and `bankruptcyReason` inputs | source-verified |

## Positive path

Filing NMP/MMP reports on time sets markers and avoids penalties; a late filing posts the published capped penalty once and is visible as an overdue deadline.

## Negative / guard path

A duplicate filing for the same year is a no-op; a missing requirement returns a specific rejection; the MMP cap bounds the charge.

## Exact source citations

- src/farmbench/engine/compliance-system.ts#evaluateComplianceFiling#COMPLIANCE_FILING_REQUIREMENTS
- src/farmbench/engine/compliance.ts#sweepComplianceFilings#sweepMmpDeadlines#auditComplianceFilings
- src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


No source-verified finding at this stage; see `findings-and-fixes.md` for cross-stage items.
