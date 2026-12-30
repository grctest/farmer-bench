# Stage 05 — Live path versus advisory

**Verdict: Fully functional for the named helpers (source-verified).** `recordCertificationPractice`, `certificationAuditFires`, `suspendCertification` and `certificationRecordsComplete` are all reachable from live tool/Night callers and change persistent state and money; none is notice-only. Two recovery/label quirks remain (OT-02, OT-11).

## Live-caller audit

| Symbol | Live caller(s) | State/money effect | Verdict |
|---|---|---|---|
| `recordCertificationPractice` | `log_certification_record` handler; `assign_task` `records_filing` in `labor.ts` | appends to `applications[].records`, increments `recordCount` | **live** (labor path is evidence-free — OT-06) |
| `certificationRecordsComplete` | `resolveCertificationSale`; `auditCertificationsNight`; `applyCertificationInspection`; `get_certifications`; `buildSalesObservationSlices` (`observe-views.ts`); `certificationExpectedRecords` sibling | gates premium, triggers audit, drives readouts | **live** |
| `certificationAuditFires` | `certificationAuditDecision` → sale, `auditCertificationsNight`, `applyCertificationInspection` | seeded per application-year | **live** |
| `suspendCertification` | `auditCertificationsNight`; `resolveCertificationSale`; `applyCertificationInspection` | sets `status:'suspended'`, `suspendedUntil*`, `lastAuditPassed:false` | **live** |
| `certificationRecordsComplete` (observation) | `buildSalesObservationSlices` | `recordsComplete` + `enablingTool` | **live** (CER-01 resolved) |
| `auditCertificationsNight` | `settlementSweepsNight` → `createFinanceSystem` Night → `systems.ts` finance tick | suspends, records `certification_fraud`, posts 50,000¢ fine per caught claim | **live** |
| `settleCertificationFraudFines` | `auditCertificationsNight`, `resolveCertificationSale` | ledger `fines` debit; cash or `accounts_payable` credit | **live** |
| `certificationLowDriftTicketRecorded` | `certificationPracticeReady` (pollinator branch) | blocks pollinator enrolment | live, pollinator-only |
| `certificationHabitatWorkRecorded` | `certificationPracticeReady` (pollinator branch) | blocks pollinator enrolment | live, pollinator-only |
| `POLLINATOR_LOW_DRIFT_MIN_BUFFER_M` | `certificationLowDriftTicketRecorded` | 15 m buffer threshold | live constant |
| `regulatorStandingView` | `observe-views.ts` (`regulatorStanding`) | observation only | live read |
| `certificationPremiumUnitsUsed` | `resolveCertificationSale` | reads prior year units from `programsState.funds` | live (no observation caller) |

`fsaEligibility`, `arcPaymentCents`, `crpEnrollmentEffects`, `allocateExtendedPrograms`, `postFsaArcPlc` belong to the program prompts; they exist, and `postFsaArcPlc` is called from `settlementSweepsNight`, but no certification flow depends on them. Not audited further here.

## Night path trace (organic_transitional)

1. `systems.ts` builds `finance` with `certificationDefinitions: catalog.certifications.certifications` (line 122).
2. Each Night tick calls `createFinanceSystem(...).run` → `settlementSweepsNight(next, ctx)` (`finance-system.ts:181`).
3. `settlementSweepsNight` (`lending-night.ts:153`) calls `auditCertificationsNight` when `extendedSystems.certifications.applications.length > 0` (line 179-181), passing `certificationsWithTransitional(ctx.certificationDefinitions ?? [])`.
4. For each active claim with incomplete records and no `certification_audited:<id>:<year>` marker:
   - stamps a seeded fired/skipped marker into `programsState.applications`,
   - writes `lastAuditYearIndex` and `lastAuditPassed:false`,
   - on a fired draw: `suspendCertification`, `recordViolation(kind:'certification_fraud')`, then `settleCertificationFraudFines`.
5. `assertStateInvariants` (via dispatcher and persistence) validates `certifications.applications` — ids unique, status enum, acres > 0, feeCents/recordCount safe integers, records bounded and well-formed.

## Suspension / reinstatement

- Effective status is clock-derived: `certificationStatus` checks `suspendedUntil*` against the current ordinal, then `expiresAt`, then transition end. A 365-day suspension lapses without a tool call.
- `reinstate_certification` (`compliance.ts`, order 77.5) validates the application is suspended, computes the fee via `certificationReinstatementFeeCents` (1,500¢ × enrolled acres), rejects `INSUFFICIENT_FUNDS` with `enablingTool: borrow_operating_line`, posts the fee, and calls `reinstateCertification`.
- **OT-02 (High)**: `reinstateCertification` constructs the restored application without copying `application.records` (the field list omits it), while keeping `recordCount`. All previously filed dated evidence is dropped, so `certificationRecordsComplete` returns false until the agent re-files (and historical year proofs cannot be restored from the application object).

## Evidence matrix

| Concern | Tool / action | Predicate | Handler / caller | Engine mutation | Persisted | Observation | Symbol | Evidence |
|---|---|---|---|---|---|---|---|---|
| Night audit | automatic Night | applications non-empty | `settlementSweepsNight` | `auditCertificationsNight` | markers, `status`, violations, fine | deadlines, `get_certifications.lastAuditYearIndex`, notices | `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` | source-verified |
| Sale audit | sale tools | records incomplete | sale handler | `resolveCertificationSale` | same | sale result fields | `resolveCertificationSale` | source-verified |
| Packet audit | `compile_audit_packet` | `enforceInspection !== false` | `labor.ts` | `applyCertificationInspection` | `status`, markers (no fine) | `AUDIT_FAILED` notice; payload ids | `src/farmbench/engine/labour-management.ts#applyCertificationInspection` | source-verified |
| Reinstatement | `reinstate_certification` | status suspended, cash ≥ fee | `compliance.ts` | `reinstateCertification` | status restored; **records dropped** | status, fee data | `src/farmbench/engine/certifications.ts#reinstateCertification` | source-verified |

## Issues

- **OT-02 (High)** reinstatement loses dated records.
- **OT-11 (Low)** `applyCertificationInspection` reports a missed draw as `passedApplicationIds` even though records are incomplete; `compile_audit_packet` also suspends without posting the fraud fine, unlike the Night and sale paths (the claim is left suspended before Night can price it).
