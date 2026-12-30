# Stage 05 — Live path versus advisory

**Verdict: Functional with recovery/timing findings (source-verified).** `recordCertificationPractice`, `certificationAuditFires`, `suspendCertification` and `certificationRecordsComplete` are all seeded, live and consequential; audits change state, cash and standing. The reinstatement path corrupts persisted evidence (**LC-01**), and the annual audit timing is exposed before the record is due (**LC-03**).

## Scope

Verify each named certification helper is live, seeded and consequential (not advisory-only), and identify any audit/suspension that changes only a notice.

## Trace (caller → effect)

| Helper | Live caller(s) | Effect | Persisted | Disposition |
|---|---|---|---|---|
| `recordCertificationPractice` | `tools/registry/certification.ts#log_certification_record` (line 338); `tools/registry/labor.ts` records-filing task (line 1484) | appends dated evidence / increments counter | `extendedSystems.certifications.applications[].records`, `recordCount` | live; labour writer is evidence-free (LC-05) |
| `certificationRecordsComplete` | `resolveCertificationSale` (line 1249), `auditCertificationsNight` (line 864), `get_certifications` (line 458), `buildSalesObservationSlices` (line 2422), `compileInspectionPacket` (`labour-management.ts:417`) | gates premium and audit | none (derived) | live and consequential |
| `certificationAuditFires` | `certificationAuditDecision` (line 697) ← `auditCertificationsNight` (line ~880), `resolveCertificationSale` (line 1256), `applyCertificationInspection` (`labour-management.ts:464`) | seeded 10% annual draw keyed to application/year, not day | outcome markers `certification_audited:<id>:<year>:fired|skipped` in `programsState.applications` | live; timing issue LC-03 |
| `auditCertificationsNight` | `settlementSweepsNight` (`finance/lending-night.ts:181`), invoked from `createFinanceSystem` Night on any state with ≥1 application; definitions flow from `systems.ts:122` → `finance-system.ts` → `ctx.certificationDefinitions` | suspends caught claims, records violation, posts fine | application `status/suspendedUntilDay/YearIndex`, `lastAuditYearIndex/Passed`, compliance violation, ledger | live, not advisory |
| `suspendCertification` | `auditCertificationsNight` (line 909), `resolveCertificationSale` (line 1268), `applyCertificationInspection` (`labour-management.ts:490`) | sets `suspended` + 365-day bound + `lastAuditPassed: false` | application state | live and consequential: removes `activeCertifications` membership, causing `CERTIFICATION_REQUIRED` at `food_hub` and 0% premium |
| `reinstateCertification` | `tools/registry/compliance.ts#reinstate_certification` (line 1157) | charges `fee_cents_per_acre × acres`, clears suspension, restores status | application; ledger | live; **drops `records` (LC-01)** |
| `certificationPracticeReady` | `apply_certification` (line 181) | gates enrolment on eligible crop evidence | — | live |
| `certificationEvidenceCorroborated` | `log_certification_record` (line 323) | refuses uncorroborated/future records | — | live |
| `certificationPremiumPct` / `resolveCertificationSale` | listed in stage 04 | pays or withholds 12% and audits | ledger + funds | live |

## Evidence matrix

| Check | Result | Basis |
|---|---|---|
| Audit is seeded, not bookable | Pass | `certificationAuditFires` draws from `rngPhaseCoordinate(yearIndex, 'night', 'certification', applicationId)`, no day; `seededAuditSchedule` in `get_certifications` publishes only `basis:'seeded'`, `bookable:false`, probability |
| Night path runs | Pass | `settlementSweepsNight` is a fixed member of `createFinanceSystem`; definitions are supplied by `catalogSystemOptions`/`systems.ts` line 122 |
| Suspension is consequential | Pass | `activeCertifications` excludes suspended; `sell_direct` returns `CERTIFICATION_REQUIRED`; premium 0 |
| Fine is posted once | Pass | `settleCertificationFraudFines` posts `INSPECTION_FINE_CENTS.certification_fraud` = 50,000c to `fines` against `cash`/`accounts_payable`; marks the matching violation inspected |
| Audit outcome is latched | Pass | `certificationAuditDecision` reads/writes `certification_audited:<id>:<year>:fired|skipped`; sale and Night share it |
| Suspension recovery preserves evidence | Fail | `reinstateCertification` drops `records` (LC-01) |
| Audit evaluated only when a record is due | Fail | `certificationRecordsComplete` is false immediately after enrolment, so the draw can run on the first incomplete Night/sale (LC-03) |
| Any audit/suspension that changes only a notice | None found | Night and sale paths both suspend and fine; `compile_audit_packet` suspends, also consequential (no fine, separate path) |

## Issues

- **LC-01 (High)** reinstatement loses dated evidence.
- **LC-03 (Medium)** the annual audit can fire on the first incomplete Night/sale before the annual record is due.
- The `fsaEligibility` / `crpEnrollmentEffects` boundary was checked only for liveness; no certification coupling was found, and program lifecycles remain with the program prompts.
