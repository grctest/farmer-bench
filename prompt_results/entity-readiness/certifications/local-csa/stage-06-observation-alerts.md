# Stage 06 — Observation and alerts

**Verdict: Partially functional (source-verified).** Status, complete-records, eligible crops, audit posture and most enabling-tool hints are exposed, but enrolled `acres`, an annual-record due date and the correct recovery tool for a suspended claim are missing; the withheld-premium notice points at the wrong tool.

## Scope

Verify `get_certifications` and `buildObservation` disclose the certification's current status, due dates, eligible acres/crops, payment day and next enabling tool.

## What the surfaces publish (source-verified)

| Field | `get_certifications` (`tools/registry/certification.ts:383`) | Observation (`buildObservation().sales.credentials`) | Notes |
|---|---|---|---|
| Program terms | `availablePrograms[]`: id, name, category, transitionYears, premiumPct, premiumCarryoverOnly, feeCentsPerAcre, auditProbabilityPct, annualRecordRequirement, eligibleCrops, eligibleProducts, reachableThisRun | same `availablePrograms[]` | exposed |
| Application | applicationId, certificationId, name, status, daysRemaining, premiumPct, unreachableThisRun, recordCount, expectedRecords, recordsComplete, lastAuditYearIndex, lastAuditPassed, lastAuditSkipped, auditSchedule, enablingTool | id, certificationId, name, status, recordCount, expectedRecords, recordsComplete, cropIds, transitionYears, auditChancePct, transition days, feeCentsPerAcre, premiumPct, enablingTool | exposed |
| Enrolled acres | **absent** | **absent** | LC-02 |
| Record due date | **absent** (`expectedRecords` only) | **absent** | LC-02 |
| Eligible acres/crops | `availablePrograms[].eligibleCrops` (catalog list); no per-farm eligible acreage | same | partial |
| Payment day | n/a — the premium is applied at sale time by `resolveCertificationSale`; there is no certification payment settlement | n/a | correct by design |
| Next enabling tool | 'log_certification_record' only for certified-with-incomplete-records, otherwise 'get_certifications' (self-loop) | 'get_certifications' or 'log_certification_record' | wrong for suspended/expired → LC-02 |

## Deadline wall and alerts

- `src/farmbench/engine/observe-alerts.ts` (lines 960–990) pushes a certification expiry row only when `expiresAt` is set (never for `local_csa`) and a reinstatement row when a suspension exists.
- The `transition_completion` row (lines 1275–1290) is explicitly restricted to `application.certificationId === 'organic_transitional'`. `local_csa` therefore has **no** annual-record deadline row even when `recordsComplete` is false.
- The `CERTIFICATION_PREMIUM_WITHHELD` notice appended in `resolveCertificationSale` is mapped to enabling tool `apply_certification` in the alert table (`observe-alerts.ts:5720`) — LC-04. The sale result itself correctly reports `enablingTool: 'log_certification_record'`.
- `auditSchedule` publishes only `{basis:'seeded', bookable:false, seedBound, auditProbabilityPct}`; firing days are deliberately withheld (good).

## Evidence matrix

| Concern | Tool / surface | Handler / engine | Persisted | Symbol | Evidence |
|---|---|---|---|---|---|
| Status / records | `get_certifications` | `certificationStatus`, `certificationRecordsComplete`, `certificationExpectedRecords` | `extendedSystems.certifications` | `tools/registry/certification.ts:383` | source-verified |
| Observation slice | `get_observation` → `sales.credentials` | `buildSalesObservationSlices` | same | `engine/observe-views.ts:2404–2465` | source-verified |
| Terms / eligible crops | `get_certifications`, `sales.credentials.availablePrograms` | `certificationRows()` | catalog | `engine/observe-views.ts:2381` | source-verified |
| Next tool | both | status-dependent branch | — | `tools/registry/certification.ts:472–487` | source-verified |
| Due dates | `namedDeadlines` | expiry/reinstatement only; transition row only for organic_transitional | — | `engine/observe-alerts.ts:960–990, 1275–1290` | source-verified |
| Withheld-premium alert | notice | `CERTIFICATION_PREMIUM_WITHHELD` | `notices` | `observe-alerts.ts:5720`; `certifications.ts:1290` | source-verified |
| Audit posture | `get_certifications` | `seededAuditSchedule` | — | `tools/registry/certification.ts:41` | source-verified |

## Issues

- **LC-02 (Medium)** no enrolled `acres`, no record due date/alert, and wrong next-enabling tool for suspended (`get_certifications` self-loop / `log_certification_record` instead of `reinstate_certification`).
- **LC-04 (Low)** `CERTIFICATION_PREMIUM_WITHHELD` maps to `apply_certification` in the alert surface.
- A `local_csa` premium is sale-time, so the absent "payment day" is not a defect.
