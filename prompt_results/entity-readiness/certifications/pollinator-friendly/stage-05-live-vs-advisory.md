# Stage 5 - Live path versus advisory

**Verdict: Pass.** Every symbol the prompt names is live: `recordCertificationPractice`, `certificationAuditFires`, `suspendCertification` and `certificationRecordsComplete` all have production callers, and suspension changes the premium and posts a fine rather than only a notice. The one dead certification path is `expiresAt` (CER-07), which is reported separately.

Worked example: seed `1`, `realism_v1`, `standard` opening, 365 days / 1,460 ticks. No runtime probe.

## Evidence matrix

| Symbol | Live caller(s) | Consequence | Verdict | Evidence |
|---|---|---|---|---|
| `recordCertificationPractice` | `log_certification_record` (`tools/registry/certification.ts:348`); `assign_task records_filing` (`tools/registry/labor.ts:1450`) | Appends records / increments recordCount; feeds completeness | Live | source-verified |
| `certificationAuditFires` | Night audit (`certifications.ts:785-790`), sale audit (`1160-1165`), `get_certifications` audit schedule read (`tools/registry/certification.ts:42-74`) | Seeded 15% draw; a hit suspends and fines | Live, seeded on the `events` stream | source-verified |
| `suspendCertification` | Night audit (`815-819`), sale audit (`1171-1175`), `compile_audit_packet` via `applyCertificationInspection` (`labour-management.ts:475-479`) | Sets `suspended` + `suspendedUntil*`; removes the premium; NAV bucket flips negative | Live | source-verified |
| `certificationRecordsComplete` | Sale resolution (`1155`), `get_certifications` (`tools/registry/certification.ts:468,489`), observation (`observe-views.ts:1149,1229,1633`), inspection packet (`labour-management.ts:416`), `certificationPremiumPct` with `requireRecords` (`certifications.ts:318`) | Decides premium and audit exposure | Live | source-verified |
| `certificationLowDriftTicketRecorded` | `certificationPracticeReady` only (`certifications.ts:507`) | Gates enrolment | Live (narrow) | source-verified |
| `certificationHabitatWorkRecorded` | `certificationPracticeReady` only (`certifications.ts:508`) | Gates enrolment | Live (narrow) | source-verified |
| `auditCertificationsNight` | `settlementSweepsNight` (`finance/lending-night.ts:132-144`) | Night audit, marker, suspension, fine | Live | source-verified |
| `certificationStatusFromState` | observation, profit opportunities, scoring NAV (`observe-views.ts`, `profit-opportunities.ts:682`, `scoring.ts:864`) | Derived status read | Live | source-verified |
| `certificationDaysUntilReinstatement` | `reinstate_certification` (`tools/registry/compliance.ts:1085,1179`) | Published recovery clock | Live | source-verified |
| `reinstateCertification` | `reinstate_certification` (`compliance.ts:1146`) | Clears suspension, restores certified status | Live | source-verified |
| `expiresAt` branch | No writer anywhere | Expiry status and `certification_expiry` deadline are unreachable | **Dead** | source-verified; `grep expiresAt` finds only readers and a preserving copy |

## Boundary note - programs, not this entity

`fsaEligibility`, `arcPaymentCents`, `postFsaArcPlc`, `crpEnrollmentEffects` and `allocateExtendedPrograms` belong to the program surface (`src/farmbench/engine/programs.ts`, `src/farmbench/engine/fsa.ts`, `src/farmbench/engine/finance/lending-night.ts:129`, `src/farmbench/tools/registry/leases.ts:2249`). `allocateExtendedPrograms` has no production caller and is documented as an advisory helper in `lat.md/information-programs.md`. No pollinator certification code imports or depends on them (`certifications.ts` imports only ids, rng, clock, compliance, forage, ledger, welfare, markets and state types), so they are out of scope here and are not scored as pollinator findings.

## Findings

- **CER-07 (Low)** - the expiry branch is the only dead certification path.
- **PF-N13 (Low)** - `lastAuditPassed` is written but never becomes true from an audit.
