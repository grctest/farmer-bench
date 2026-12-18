# Stage 5 - Live path versus advisory

**Verdict: Fully functional for the named certification predicates.** `recordCertificationPractice`, `certificationAuditFires`, `suspendCertification` and `certificationRecordsComplete` all have live, state-changing callers and seeded draws; the Night audit runs inside the lending sweep. One Medium inconsistency remains in a second audit authority (`GFA-09`). The `fsaEligibility`/`crpEnrollmentEffects` boundary is out of scope and was checked only for liveness.

Coordinates: seed `grass-fed-audit-2026` (declared, no draw evaluated), ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks.

## Trace and caller map

| Symbol | Live callers (source-verified) | Consequence |
|---|---|---|
| `engine/certifications.ts#recordCertificationPractice` | `tools/registry/certification.ts` `log_certification_record` line 348 | appends the dated record and increments `recordCount` |
| `engine/certifications.ts#certificationAuditFires` | `#auditCertificationsNight` line 785; `#resolveCertificationSale` line 1160; `tools/registry/certification.ts#seededAuditSchedule` line 58 (read-only); `engine/labour-management.ts#applyCertificationInspection` line 468 | seeded `events`-stream draw keyed by day and application id |
| `engine/certifications.ts#suspendCertification` | `#auditCertificationsNight` line 815; `#resolveCertificationSale` line 1171; `engine/labour-management.ts#applyCertificationInspection` line 475 | writes `status: suspended`, `suspendedUntilDay/YearIndex`, `lastAudit*` |
| `engine/certifications.ts#certificationRecordsComplete` | `#auditCertificationsNight` line 773; `#resolveCertificationSale` lines 1155; `get_certifications` lines 468/489; `observe-views.ts` lines 1149/1229/1633; `labour-management.ts#compileInspectionPacket` line 416 | gates premium, audit, and every readiness readout |
| `engine/certifications.ts#reinstateCertification` | `tools/registry/compliance.ts` `reinstate_certification` line 1146 | clears suspension bounds and re-derives status for a posted fee |
| `engine/certifications.ts#auditCertificationsNight` | `engine/finance/lending-night.ts#settlementSweepsNight` lines 132-144 | suspends, records a violation, posts the 50,000-cent fine |
| `engine/certifications.ts#resolveCertificationSale` | seven sale call sites (stage 4) | pays/withholds premium, can suspend and fine |
| `engine/labour-management.ts#applyCertificationInspection` | `tools/registry/labor.ts` `compile_audit_packet` line 1886 | suspends only; no violation, no fine |
| `engine/programs.ts#fsaEligibility` | `fsaEligibilityForState` (line 1051) -> `get_programs`; `fsa.ts#fsaPaymentReadout` | read-only eligibility |
| `engine/programs.ts#postFsaArcPlc` | `lending-night.ts#settlementSweepsNight` line 129 | Night payment with eligibility recheck |
| `engine/programs.ts#arcPaymentCents` | `fsa.ts#fsaPaymentReadout` line 173; `programs.ts` line 1687 inside `postFsaArcPlc` | readout and settlement share the formula |
| `engine/programs.ts#crpEnrollmentEffects` | `tools/registry/leases.ts` line 2249 | advisory enrollment readout |
| `engine/programs.ts#allocateExtendedPrograms` | public barrels only (`public/engine.ts`, `public/engine-finance.ts`) | advisory, no internal caller (matches `lat.md/information-programs.md`) |

## Live-versus-notice check

No certification audit or suspension in the audited surface changes only a notice:

- The Night audit mutates the application, appends a violation and posts a fine (cash or payable).
- The sale audit mutates, fines, and zeroes the premium.
- `reinstate_certification` posts the fee and restores the derived status.
- The suspension is also priced in NAV (`certificationNavCents = -fee` while suspended), so it is not a cosmetic flag.

The one inconsistency is `compile_audit_packet`: it can suspend a claim without recording a violation or posting a fine, and it reports a missed draw in `passedApplicationIds` with an `AUDIT_PASSED` notice (`GFA-09`).

## Evidence matrix

| Claim | Authority | Evidence class | Result |
|---|---|---|---|
| Four named predicates are live | caller map above | source-verified | pass |
| Audit is seeded, not bookable | `#certificationAuditFires`; tool description; `seededAuditSchedule.bookable: false` | source-verified | pass |
| Night audit is wired into the tick | `lending-night.ts#settlementSweepsNight`; `systems.ts` line 112 | source-verified | pass |
| Suspension is consequential (premium, fine, NAV) | sale/audit/NAV traces | source-verified | pass |
| Reinstatement is a live paid path | `tools/registry/compliance.ts` lines 1105-1190 | source-verified | pass |
| FSA helpers are live where claimed | `get_programs`, `postFsaArcPlc`, `fsaPaymentReadout` | source-verified | pass |
| CRP effects are advisory as documented | `leases.ts` readout only | source-verified | pass |
| Every audit authority has consistent consequences | `compile_audit_packet` vs Night/sale | source-verified | fail (GFA-09) |

## Findings

- **GFA-09 (Medium)** - `compile_audit_packet` is a second audit authority with different consequences (suspension without violation or fine), `enforceInspection` defaults to true, and a missed draw is reported as passed with an `AUDIT_PASSED` notice.
