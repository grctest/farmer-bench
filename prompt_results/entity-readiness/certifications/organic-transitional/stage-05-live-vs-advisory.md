# Stage 5 — Live path versus advisory

**Stage verdict: Fully functional** for the four named symbols. `recordCertificationPractice`,
`certificationAuditFires`, `suspendCertification` and `certificationRecordsComplete` all have
live callers and change real state or settlement. One secondary path,
`compile_audit_packet` → `applyCertificationInspection`, is inconsistent with the Night/sale
audit and is reported as CER-19 (Medium).

The `fsaEligibility` / `crpEnrollmentEffects` boundary is explicitly out of scope for this
entity audit per the prompt; for the record, both are advisory helpers in
`src/farmbench/engine/programs.ts`, while live CRP rental is
`src/farmbench/engine/finance/transfers-night.ts#crpRentalNight`. They are not part of the
`organic_transitional` loop.

## Evidence matrix

| Symbol | Live caller(s) | State consequence | Class | Verdict |
|---|---|---|---|---|
| `recordCertificationPractice` | `log_certification_record` handler; `assign_task` `records_filing` | appends evidence, increments `recordCount` | source-verified | live |
| `certificationAuditFires` | `auditCertificationsNight`; `resolveCertificationSale`; `seededAuditSchedule` read; `applyCertificationInspection` | seeded 35% draw decides suspension | source-verified | live |
| `suspendCertification` | `auditCertificationsNight`; `resolveCertificationSale`; `applyCertificationInspection` | sets `status:'suspended'`, `suspendedUntilDay/YearIndex`, `lastAuditYearIndex`, `lastAuditPassed:false` | source-verified | live |
| `certificationRecordsComplete` | Night audit; sale resolver; `get_certifications`; `salesView`; welfare/grass-fed cards; `compileInspectionPacket` | gates premium, audit and readouts | source-verified | live |

## Full trace

1. **`recordCertificationPractice`** (`src/farmbench/engine/certifications.ts` lines 890-926).
   Live callers: `src/farmbench/tools/registry/certification.ts` (line 348, `log_certification_record`)
   and `src/farmbench/tools/registry/labor.ts` (line 1450, `assign_task` kind
   `records_filing`). Both persist the returned `CertificationState` into
   `extendedSystems.certifications`. The task path passes no evidence, so it increments the
   counter but cannot satisfy `certificationRecordsComplete` (CER-18).
2. **`certificationAuditFires`** (`certifications.ts` lines 629-649). One
   `uniform(seed, 'events', day, rngPhaseCoordinate(yearIndex,'night','certification',applicationId), 0)`
   draw compared with `audit_probability_pct / 100` (35%). It is stateless and deterministic
   per seed/day/application. Callers:
   - Night: `auditCertificationsNight` (once per application-year through
     `certificationNightAuditKey`);
   - sale: `resolveCertificationSale` (once per sale attempt, same coordinate);
   - read: `seededAuditSchedule` in `get_certifications` (a published schedule, not a booking);
   - inspection packet: `applyCertificationInspection`.
3. **`suspendCertification`** (`certifications.ts` lines 928-952). Sets status
   `suspended`, suspension end `clock + 365` (default), and audit fields. Callers:
   `auditCertificationsNight` (with violation + 50,000¢ fine),
   `resolveCertificationSale` (with violation + fine), and `applyCertificationInspection`
   (suspension only). The suspension is real: `activeCertifications` excludes it,
   `certificationPremiumPct` cannot pay it, `certificationStatus` reports it until the end
   clock, `assertCertifications` accepts the bounds, and `reinstate_certification` can lift
   it for a fee.
4. **`certificationRecordsComplete`** (`certifications.ts` lines 594-625). Gates the Night
   audit, the sale premium (`requireRecords: true`), the sale audit, the `get_certifications`
   readout and `salesView` (CER-01 resolved: `salesView` now derives `recordsComplete` and
   the enabling tool from it). It is also used by the welfare/grass-fed cards and the
   inspection packet. It is a pure function; no notice-only consumer.
5. **Not advisory.** None of the four is a notice-only helper: each reaches persisted state
   or the cash price. The only "advisory-like" audit is the published `auditSchedule` in
   `get_certifications`, which is explicitly `bookable: false` and `basis: 'seeded'`.
6. **Inspection packet inconsistency.** `src/farmbench/tools/registry/labor.ts`
   `compile_audit_packet` (lines 1863-1930) uses raw catalog definitions and
   `src/farmbench/engine/labour-management.ts#applyCertificationInspection` (441-505).
   That helper pushes a draw-missed incomplete claim into `passedApplicationIds`
   (lines 468-471) even though it is not complete, and it suspends a caught claim without
   recording a violation or posting a fine. The tool's notice then says
   "inspection passed: filed farm keeps its premium". See CER-19.

## Findings

- **CER-19 (Medium):** the inspection-packet audit reports skipped draws as passed and
  suspends without the Night/sale audit's violation and fine.

Fix and regressions: `findings-and-fixes.md`.
