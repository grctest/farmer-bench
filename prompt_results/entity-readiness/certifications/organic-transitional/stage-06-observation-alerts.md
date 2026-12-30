# Stage 06 — Observation and alerts

**Verdict: Partially functional (source-verified).** Status, record completeness and the next enabling tool are published through `get_certifications` and `buildObservation` (`sales.credentials`), and the sale-gate contradiction (CER-01) is fixed. Enrolled acres, the cap basis and a forward-looking record deadline are missing, and the reinstatement deadline date is wrong.

## Surfaces checked

| Surface | Path | Content |
|---|---|---|
| `get_certifications` | `tools/registry/certification.ts` | `availablePrograms[]` (id, name, category, transitionYears, premiumPct, premiumCarryoverOnly, feeCentsPerAcre, auditProbabilityPct, annualRecordRequirement, eligibleCrops, eligibleProducts, reachableThisRun) + `certifications[]` (applicationId, certificationId, name, status, daysRemaining, premiumPct, unreachableThisRun, recordCount, expectedRecords, recordsComplete, lastAuditYearIndex, lastAuditPassed, lastAuditSkipped, auditSchedule, enablingTool) + `active[]` |
| `buildObservation` | `engine/observe.ts:5509` → `buildSalesObservationSlices` (`observe-views.ts:1574`) | `sales.credentials.certifications[]` (id, certificationId, name, status, recordCount, expectedRecords, recordsComplete, cropIds, transitionYears, auditChancePct, transitionStarted*, transitionCertified*, transitionDaysRemaining, feeCentsPerAcre, premiumPct, enablingTool) and `availablePrograms[]` |
| `namedDeadlines` | `engine/observe-alerts.ts:780` | `transition_completion` for `organic_transitional` only (due = `certifiedAt`), `certification_reinstatement` when suspended, `certification_expiry` when `expiresAt` exists |
| `complianceRequirements` | `engine/compliance.ts:1030` | `certification:<id>` row with `enablingTool` (reinstate / log / apply), `evidenceRequired` |
| `get_nmp_status` | observe/finance tools | publishes the compliance requirement list including the certification row |
| NAV | `engine/scoring.ts:967` | `certificationNavCents` = +fee while certified, −fee while suspended |

## Observed vs expected

| Item | Expected | Actual (source) |
|---|---|---|
| Current status | shown | `certificationStatusFromState` in sales view, `certificationStatus` in `get_certifications` (agree for transition 0) |
| Record completeness | derived, not stored | `recordsComplete` from `certificationRecordsComplete` (CER-01 resolved) |
| Next enabling tool | shown | `log_certification_record` while incomplete, `get_certifications` otherwise |
| Eligible crops | shown | `availablePrograms[].eligibleCrops`, `certifications[].cropIds` |
| Enrolled acres (cap basis) | shown | **absent** from both `get_certifications` and sales view (OT-05) |
| Annual record deadline | should show a forward due date | no per-year record deadline; only `transition_completion` at the (already elapsed) `certifiedAt` (OT-07/Q) |
| Payment day | n/a (no annual payment; premiums are per sale) | honest — no payment-day field inventing one |
| Audit calendar | must not expose firing days | only `auditProbabilityPct`, `basis:'seeded'`, `bookable:false` — correct |
| Suspension reinstatement deadline | due at `suspendedUntilYearIndex/Day` | computed from `suspendedUntilDay` against the *current* `yearIndex`, ignoring `suspendedUntilYearIndex`: a 365-day suspension on day N reports due day N **today** instead of next year (OT-07) |
| Withheld premium explanation | every sale result | present in spot/direct/elevator/specialty/livestock; **absent** from `sell_forage`; the three bypassing outlets return nothing (OT-01/OT-05) |

## Evidence matrix

| Concern | Tool / action | Schema field | Handler | Engine read | Symbol | Evidence |
|---|---|---|---|---|---|---|
| Program catalogue read | `get_certifications` | `availablePrograms`, `certifications`, `active` | `certificationToolEntries[2].tool.invoke` | `certificationsWithTransitional`, `certificationUnreachableThisRun` | `get_certifications` | source-verified |
| Observation mirror | `buildObservation` | `sales.credentials.certifications` | `buildSalesObservationSlices` | `certificationRecordsComplete`, `certificationStatusFromState`, `certificationExpectedRecords` | `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` | source-verified |
| Deadlines | `buildObservation.deadlines` | `kind:'transition_completion'` / `'certification_reinstatement'` | `namedDeadlines` | `application.certifiedAt` / `suspendedUntilDay` | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` | source-verified |
| Compliance row | `get_nmp_status` | requirement list | `complianceRequirements` | `application.status` (stored, not derived — OT-11b) | `src/farmbench/engine/compliance.ts#complianceRequirements` | source-verified |
| Alerts | `allAlerts` | `CERTIFICATION_PREMIUM_WITHHELD` mapped to `apply_certification` | observe-alerts | notices | `observe-alerts.ts:5720` | source-verified |
| NAV asset | `buildObservation` / curriculum | `certificationNavCents` | `computeDetailedNav` | `certificationStatusFromState` | `src/farmbench/engine/scoring.ts` | source-verified |

## Issues

- **OT-05 (Medium)** enrolled acres and the cap basis (`enrolledAcres`, `saleUnits`, `prorationBasis`) are not published, so the agent cannot reconcile the capped premium.
- **OT-07 (Low)** the reinstatement deadline ignores `suspendedUntilYearIndex`; a same-day-of-year suspension reports due today instead of one year out.
- Transition deadline for `organic_transitional` fires at `certifiedAt` (the enrolment day), i.e. already elapsed; no forward annual record deadline is emitted.
- **OT-11b (Low)** `complianceRequirements` uses the stored `application.status`, which can be stale after a suspension lapses (`certificationStatus` would say certified).
