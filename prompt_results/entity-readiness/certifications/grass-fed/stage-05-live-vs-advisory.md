# Stage 5 — Live path versus advisory

## Verdict

**Fully functional** (source-verified; runtime not re-probed). `recordCertificationPractice`, `certificationAuditFires`, `suspendCertification` and `certificationRecordsComplete` all have live callers and persist consequences; no audit or suspension is notice-only.

## Scope

Confirm that the record, audit, suspension and completeness helpers are reachable from the public dispatcher and from Night, that their outcome changes persisted state and settlement, and not just a notice. The `fsaEligibility`/`crpEnrollmentEffects` boundary is noted for the program prompts only.

## Evidence matrix

| Helper | Live caller(s) | Consequence | Class |
|---|---|---|---|
| `#recordCertificationPractice` | `log_certification_record` handler (public tool); also direct test call | appends persisted dated record, increments `recordCount` | source-verified |
| `#certificationAuditFires` | `#certificationAuditDecision` ← `#auditCertificationsNight`, `#resolveCertificationSale`, `applyCertificationInspection` | chooses the single per-application-year seeded outcome (persisted marker) | source-verified |
| `#suspendCertification` | `#auditCertificationsNight`; `#resolveCertificationSale`; `applyCertificationInspection` (via `compile_audit_packet`) | sets `status='suspended'`, `suspendedUntilDay/YearIndex`; removes active premium; triples the fraud violation/fine | source-verified |
| `#certificationRecordsComplete` | `#certificationPremiumPct`; `#resolveCertificationSale`; `#auditCertificationsNight`; `get_certifications`; `log_certification_record`; `#grassFedCertificationView`; `#welfareCertificationView`; `#buildSalesObservationSlices`; `compileInspectionPacket` | gates the premium, the audit, and every readout | source-verified |
| `#certificationAuditDecision` | sale and Night paths | persists `certification_audited:<id>:<year>:fired|skipped` so the seeded draw is never re-rolled | source-verified |
| Night wiring | `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` (called by `createFinanceSystem`) | audits every active claim with incomplete records once per year, suspends on a caught draw, fines 50,000 c, records a `certification_fraud` violation | source-verified |
| `compile_audit_packet` | `src/farmbench/tools/registry/labor.ts` order 49.8 (`enforceInspection` default true) | runs the same seeded inspection (`applyCertificationInspection`), returns the draw result | source-verified |
| `reinstate_certification` | `src/farmbench/tools/registry/compliance.ts` order 77.5 | pays the fee and restores certified status (but drops records — CER-13) | source-verified |
| No notice-only audit | `#auditCertificationsNight` mutates `extendedSystems.certifications` and `compliance.violations` and posts a ledger fine; verified below | consequential | source-verified |

## End-to-end trace (audit path)

| Link | Detail | Class |
|---|---|---|
| Trigger A | Night: `settlementSweepsNight` in `lending-night.ts` (runs in the composer, every night) | source-verified |
| Trigger B | Sale: `#resolveCertificationSale` from `sell_product`/`process_livestock` (and crop paths) | source-verified |
| Trigger C | Public tool: `compile_audit_packet` (`enforceInspection: true` by default) | source-verified |
| Seed source | `context.seed` (dispatcher) / `ctx.seed` (Night); fallback `'farmbench'` where unset | source-verified |
| Decision | `#certificationAuditFires(seed, applicationId, definition, clock)` — annual coordinate `uniform(seed,'events',yearIndex, rngPhaseCoordinate(yearIndex,'night','certification',applicationId), 0) < 20%` | source-verified |
| Mutation | `#suspendCertification`; `#recordViolation({kind:'certification_fraud'})`; `#settleCertificationFraudFines` | source-verified |
| Persisted state | `extendedSystems.certifications.applications[].status/suspendedUntil*`; `extendedSystems.compliance.violations[]`; `programsState.applications` markers | source-verified |
| Invariants | `#assertCertifications` validates application status enum and dates after each tick | source-verified |
| Observation/alert | `get_certifications` suspended status; `grassFedCertification.status`; `namedDeadlines` `certification_reinstatement`; Night audit notice | source-verified |
| Ledger/NAV | fine debits `fines` / credits `cash` (or `accounts_payable` to the extent cash is short); held certification NAV becomes `-feeCents` while suspended (`scoring.ts#computeDetailedNav`) | source-verified |

## Boundary notes (not findings for this entity)

- `fsaEligibility` is live through `fsaEligibilityForState` (`get_programs`, `fsaPaymentReadout`) and `postFsaArcPlc` runs in `settlementSweepsNight`; `crpEnrollmentEffects` is read by `manage_lease`/`enroll_crp` (`registry/leases.ts`). `allocateExtendedPrograms` has no production caller in `src/` (public barrel only) and belongs to the program prompts, not this certification.
- `certificationLowDriftTicketRecorded`, `certificationHabitatWorkRecorded` and `POLLINATOR_LOW_DRIFT_MIN_BUFFER_M` are live through `#certificationPracticeReady` for the pollinator category (not grass_fed).
- `regulatorStandingView` is live in the observation tail (`observe-views.ts#buildObservationTail`) and independent of grass_fed.

## Verdict rationale

Every certification-specific helper named in the prompt resolves to live dispatch and Night wiring that changes persisted status, cash, and settlement. There is no notice-only audit or suspension path for `grass_fed`.

## Low-drift findings in this stage (do not affect the live-path verdict)

- **CER-23 (Low):** `compile_audit_packet` reads `catalog.certifications.certifications` without `certificationsWithTransitional`, so a catalog lacking the transitional row would miss such an application.
- **CER-24 (Low):** the base `certification_audited:<id>:<year>` guard in `#auditCertificationsNight` is never written; idempotency is carried by the `:fired`/`:skipped` outcome markers.

Defects from other stages (records dropped on reinstatement, year-boundary audit hazard) are tracked in stages 3, 7 and 8, not here.
