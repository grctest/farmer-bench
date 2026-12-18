# Stage 5 - Live path versus advisory

- Persona: seed `1`, ruleset `realism_v1`, `standard` canonical opening, horizon 365 days / 1,460 ticks.
- Runtime: **not re-probed**. Verdict: **Pass with caveats**.

## Question

Are `recordCertificationPractice`, `certificationAuditFires`, `suspendCertification` and `certificationRecordsComplete` live, seeded and consequential - or advisory helpers with a notice-only effect?

## Evidence matrix

| # | Symbol | Live caller(s) in current source | Seeded | Consequential effect | Verdict |
|---|---|---|---|---|---|
| 5.1 | `recordCertificationPractice` | `log_certification_record` handler (`src/farmbench/tools/registry/certification.ts`) | n/a (deterministic) | writes `records`/`recordCount` → `certificationRecordsComplete` → premium eligibility and audit trigger | **live** |
| 5.2 | `certificationAuditFires` | `auditCertificationsNight` (Night), `resolveCertificationSale` (every sale path), `applyCertificationInspection` (`compile_audit_packet`), `seededAuditSchedule` (readout) | yes: `uniform(seed, 'events', day, rngPhaseCoordinate(year, 'night', 'certification', applicationId))` | decides suspension, fine and premium withholding | **live** |
| 5.3 | `suspendCertification` | `auditCertificationsNight`, `resolveCertificationSale`, `applyCertificationInspection` | via 5.2 | status `suspended` blocks `activeCertifications`, the `food_hub` outlet gate and the premium; flips `certificationNavCents` from `+fee` to `-fee` | **live** |
| 5.4 | `certificationRecordsComplete` | `certificationPremiumPct` (with `requireRecords`), `resolveCertificationSale`, `auditCertificationsNight`, `get_certifications`, `salesView`, welfare/grass-fed cards, `compileInspectionPacket` | n/a (clock-derived) | gates the 12% premium and triggers the audit | **live** |
| 5.5 | `certificationLowDriftTicketRecorded` | `certificationPracticeReady` (pollinator branch only) | n/a | pollinator enrolment gate; not reached by `local_csa` | live, out of this entity's premium path |
| 5.6 | `certificationHabitatWorkRecorded` | `certificationPracticeReady` (pollinator branch only) | n/a | same | live, out of this entity's premium path |
| 5.7 | `POLLINATOR_LOW_DRIFT_MIN_BUFFER_M` (15 m) | `certificationLowDriftTicketRecorded` | n/a | minimum buffer for a low-drift ticket | live constant, pollinator only |
| 5.8 | `regulatorStandingView` | `src/farmbench/engine/observe-views.ts` (line 6055) | n/a | published regulator standing and open violations; **no certification audit path moves regulator standing** | live view, not fed by this entity |
| 5.9 | `reinstateCertification`, `certificationReinstatementFeeCents`, `certificationDaysUntilReinstatement` | `reinstate_certification` handler (`src/farmbench/tools/registry/compliance.ts`) | n/a | paid cure of a suspension | **live** |
| 5.10 | `fsaEligibility`, `arcPaymentCents`, `crpEnrollmentEffects`, `allocateExtendedPrograms`, `postFsaArcPlc` | programs domain | n/a | out of scope here by prompt boundary; no certification caller was followed | scope boundary only |

## Full trace

- **Public tool/action.** `log_certification_record`, `get_certifications`, `apply_certification`, `reinstate_certification`, `compile_audit_packet` (labour domain).
- **Registration and availability predicate.** No certification-domain availability predicate; `compile_audit_packet` is a labour entry in `M/A/E`.
- **Handler.** The four certification tools in `certification.ts`; `reinstate_certification` in `compliance.ts`; `compile_audit_packet` in `src/farmbench/tools/registry/labor.ts`.
- **Engine mutation.** `recordCertificationPractice`, `suspendCertification`, `reinstateCertification`, `auditCertificationsNight`, `resolveCertificationSale`, `applyCertificationInspection`.
- **Scheduler/Night caller.** `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` → `auditCertificationsNight`; `covenantsNight` is the following pass.
- **Persisted state and invariants.** `extendedSystems.certifications`; audit markers in `programsState.applications`; compliance violations in `extendedSystems.compliance.violations`.
- **Observation/alert.** `salesView`, `get_certifications`, deadlines, `get_nmp_status` requirements, regulator standing.
- **Ledger/NAV settlement.** Fraud fine, reinstatement fee, sale premium, `certificationNavCents`.

## Findings

- **LCSA-03 (Medium).** The third live audit surface (`applyCertificationInspection` behind `compile_audit_packet`) is not equivalent to the Night/sale audits: a missed draw is reported as `passedApplicationIds` and the notice says the inspection passed, and a caught application is suspended without a violation record or fraud fine.
- **LCSA-02 (Medium).** The Night suspension has no notice/alert, and the readout's enabling tool points at record filing rather than reinstatement.
- **LCSA-04 (Medium).** `certificationNavCents` gives the suspension a second, book-only NAV penalty and offsets the paid fee in the holding basis.

No named helper in this stage is notice-only: each of the four audited symbols changes persisted state that a later gate reads.
