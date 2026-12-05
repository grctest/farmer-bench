# Verification — certified organic/ecosystem (manual source audit only)

**Runtime was NOT re-probed.** No shell/tests/lint/`lat check`/providers run.

## Symbol existence (all found)
- `certifications.ts`: `createCertificationApplication`, `certificationDaysRemaining`, `certificationUnreachableThisRun`, `certificationRecordsComplete`, `certificationPremiumPct`, `auditCertificationsNight`, `resolveCertificationSale`, `certificationStatus`, `certificationsWithTransitional`, `certificationHabitatWorkRecorded`/`certificationLowDriftTicketRecorded`/`POLLINATOR_LOW_DRIFT_MIN_BUFFER_M` (prompt-named new symbols present in file).
- `operations-log.ts`: `withAutoRecordedWorkOrders`, `recordsDue`, `operationsLogCoverage`, `loggedActionsFor`, `recordCompletedWorkOrder`, `fileOperationsLog`; `verification.ts#evaluateVerificationCheck`; `commands.ts#executeCommand` (intentional unwired per authority-map).
- `ecosystem-markets.ts`: `verifyEcosystemCreditsFromState`, `ecosystemCreditPaymentCents`, `ecosystemPendingClawbackCents`, `expireEcosystemRecordsForState`, `ecosystemNavCents`, `ecosystemCreditsNavCents`, `ecosystemStackingConflict`, `ecosystemEnrollmentDuplicate`.
- `programs.ts`: `postFsaArcPlc`, `fsaEligibility`, `programStackingConflict`, `allocateExtendedPrograms` (no live caller), `crpEnrollmentEffects` (published in enroll_crp response), `fsaElectionDayFor` (present, programs.ts:129).
- Registries: `certification.ts#certificationToolEntries`, `records.ts#recordsToolEntries`, `scheduler.ts#schedulerToolEntries` (auto-log materialisation + verification), `advanced-systems.ts#advancedSystemsToolEntries` (get/enroll/verify/settle ecosystem), `programs.ts#programsToolEntries` (apply_grant, season enrol, cancel, close_program_documents), `leases.ts` (enroll_crp), `finance.ts` (file_acreage_report, get_fsa_payment).
- Night: `finance/lending-night.ts#settlementSweepsNight` (postFsaArcPlc, compliance sweep/audit, certification audit), `finance/transfers-night.ts#crpRentalNight`, `finance-system.ts#createFinanceSystem` composer.
- Invariants/scoring: `invariants-extra.ts#assertOperationsLogState`, `invariants-advanced-systems.ts#assertAdvancedSystemsState`, `observe.ts#buildObservation`, `tool-codes.ts#classifyToolError/#canonicalToolCode`, `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun`.

## Live-caller spot checks
- `auditCertificationsNight` ← `lending-night.ts:147` (prompt-note resolution verified).
- `recordCompletedWorkOrder` ← `scheduler/index.ts:2269`; `withAutoRecordedWorkOrders` ← `tools/registry/scheduler.ts:1100`.
- `expireEcosystemRecordsForState` ← `compliance.ts:252` ← `sweepComplianceFilings` ← Night.
- `resolveCertificationSale` ← sell_spot, sell_direct, markets, logistics (elevator), specialty settle, livestock sales (grep-verified); **absent** from `marketing-contracts.ts` collections (disclosed in stage 04 as Not verifiable design question).
- `postFsaArcPlc` ← Night settlement sweeps (day-215 gate inside the helper).

## Not verifiable
- Catalog `credit_price_cents` magnitudes for ecosystem programs (file not read line-by-line; rates/fees verified, prices not).
- Reinstatement tool handler ledger path (engine symbols verified; handler not traced end-to-end).
- Generated fallback schemas for hand-schema-less tools; any runtime/365-day completion or profit claim; `lat check`.

## Historical disposition
- `auditCertificationsNight` Night wiring: **resolved/live** (contrary to older audit lead).
- Scheduler auto-log (`recordCompletedWorkOrder`): **live**; `executeCommand` path intentionally unwired.
- Pollinator values: catalog now 0yr/6% (prior 3yr/18% stale — prompt note correct).
- F09-01: full organic still unreachable by arithmetic; transitional path live. Medium stands.
