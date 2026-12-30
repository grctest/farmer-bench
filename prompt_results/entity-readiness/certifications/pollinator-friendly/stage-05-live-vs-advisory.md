# Stage 05 — Live path versus advisory

**Verdict: Fully functional (`source-verified`).**
The record, audit, suspension and completeness helpers are all on live call paths, not advisory-only. The audit fires from the Night scheduler and from the sale gate, and its outcome persists.

## Live-call trace

| Helper | Defined | Live caller(s) | Consequence |
|---|---|---|---|
| `recordCertificationPractice` | `src/farmbench/engine/certifications.ts:985` | `log_certification_record` handler (`src/farmbench/tools/registry/certification.ts`, invoke) | Appends dated evidence to `records[]` and increments `recordCount` |
| `certificationAuditFires` | `certifications.ts:654` | `certificationAuditDecision` (`certifications.ts:697`) | Seeded annual draw (15% for `pollinator_friendly`); day-independent coordinate |
| `certificationAuditDecision` | `certifications.ts:697` | `resolveCertificationSale` (sale path) and `auditCertificationsNight` (Night path) | Stamps `programsState.applications` markers; returns `fired` |
| `uniqueAuditDecision` / marker | `certifications.ts:735` | above | A fired/skipped decision is stored once per application-year and not re-rolled |
| `suspendCertification` | `certifications.ts:1023` | `auditCertificationsNight` (`certifications.ts:864` block) and `resolveCertificationSale` (fraud-catch block) | Sets `status: 'suspended'`, `suspendedUntilDay`, `suspendedUntilYearIndex`, `lastAuditYearIndex`, `lastAuditPassed: false` |
| `auditCertificationsNight` | `certifications.ts:839` | `settlementSweepsNight` in `src/farmbench/engine/finance/lending-night.ts:181` | Runs every Night for every active application; persists audit markers, suspension and fraud fines |
| `certificationRecordsComplete` | `certifications.ts:614` | `resolveCertificationSale`, `auditCertificationsNight`, `log_certification_record`, `compileInspectionPacket` (`src/farmbench/engine/labour-management.ts`), `get_certifications`, `salesView` | Single completeness authority |
| `certificationLowDriftTicketRecorded` | `certifications.ts:397` | `certificationPracticeReady` | Enrolment gate |
| `certificationHabitatWorkRecorded` | `certifications.ts:423` | `certificationPracticeReady` | Enrolment gate |
| `regulatorStandingView` | `src/farmbench/engine/reputation.ts` | `observe-views.ts` (`salesView` / top-level observation) | Regulator view in observation |

## Night wiring

- `src/farmbench/engine/systems.ts:122` puts the catalog `certifications` into the finance context as `certificationDefinitions`.
- `src/farmbench/engine/finance-system.ts:181` calls `settlementSweepsNight`.
- `src/farmbench/engine/finance/lending-night.ts:176` runs `postFsaArcPlc`; at `:181` it calls `auditCertificationsNight` whenever `extendedSystems.certifications.applications` is non-empty, passing `certificationsWithTransitional(ctx.certificationDefinitions ?? [])`, the run seed and `recordViolation`.
- The audit only runs for applications whose `certificationRecordsComplete` is false; complete claims are skipped. A draw miss is persisted (`lastAuditYearIndex`, skipped marker) so no second Night in the same year re-rolls it.
- Suspension and fraud fines mutate state within the returned `FarmState`; `assertStateInvariants` runs after every tool and tick (`dispatcher.ts:1660`, `tick.ts:122`).

## Program boundary check (not this entity's loop)

- `postFsaArcPlc` (`src/farmbench/engine/programs.ts:1515`) is called from Night at `lending-night.ts:176` — live.
- `fsaEligibility` (`programs.ts:350`) is used by `get_programs` (`src/farmbench/tools/registry/programs.ts:1247`) and `fsaEligibilityForState` — live read.
- `arcPaymentCents` (`programs.ts:423`) is used inside `postFsaArcPlc`.
- `allocateExtendedPrograms` (`programs.ts:673`) has no live caller in the tool/dispatcher tree (public export only).
- `crpEnrollmentEffects` (`programs.ts:755`) is an advisory helper used by lease calculations, not a certification surface.

## Evidence matrix

| Gate | Check | Evidence class | Result |
|---|---|---|---|
| Executed | Record mutation has a live caller | `source-verified` | Pass |
| Executed | Seeded audit fires from Night and sale paths | `source-verified` | Pass |
| Executed | Suspension changes persisted status and premium eligibility | `source-verified` | Pass |
| Executed | Audit markers prevent re-rolling within a year | `source-verified` | Pass |
| Consequential | A missed record can suspend a claim (15% annual draw) and fines post | `source-verified` | Pass |
| Consequential | A complete claim bypasses audit | `source-verified` | Pass |
| Boundary | Program functions are live where claimed; `allocateExtendedPrograms` is not | `source-verified` | Pass (noted) |
