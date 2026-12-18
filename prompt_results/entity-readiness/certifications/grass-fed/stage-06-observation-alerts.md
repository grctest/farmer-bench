# Stage 6 - Observation and alerts

**Verdict: Partially functional.** The grass-fed card and the certification read tool disclose status, terms, product scope, records, grazing herds, pasture and eligibility, and the sales slice derives `recordsComplete` with an enabling tool. What is missing is the enrolled acreage and fee actually paid, the next audit day, an enabling tool on the grass-fed card itself, and a correct reinstatement deadline; a suspended application is never pointed at `reinstate_certification` by `get_certifications`, and there is no alert for the annual record due at a year boundary (`GFA-04`).

Coordinates: seed `grass-fed-audit-2026` (declared, no draw evaluated), ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks.

## Trace

1. **Grass-fed card.** `src/farmbench/engine/observe-views.ts#grassFedCertificationView` (lines 1167-1245) publishes `certificationId`, `name`, `status` (from `#certificationStatusFromState`), `premiumPct`, `feeCentsPerAcre`, `auditChancePct`, `annualRecordRequirement`, `transitionYears`, `premiumCarryoverOnly`, `activationNote`, `productIds`, `recordsComplete`, `recordCount`, `expectedRecords`, the last 12 dated records, grazing herds (`paddockId !== undefined || housing === 'range'`), `pasture: {pastureAcres, paddockCount}`, `eligibility` (from `#certificationPracticeReady`) and `notModelled` (farm-level diet, no grazing season log, a grazing move alone does not corroborate a record). The shape is `src/farmbench/engine/observe.ts#GrassFedCertificationObservation` (lines 2576-2617), attached by `#buildObservationTail` (`observe.ts` lines 5340, 6049).
2. **What the card does not publish.** No `acres`, no `feeCents` paid, no `nextAuditDay`, no `enablingTool`, no `eligibleOutlets`, and no premium-proration basis. `feeCentsPerAcre` is the catalog rate, not the fee paid.
3. **Sales slice.** `#buildSalesObservationSlices` (lines 1622-1659) lists each application with `status` from `#certificationStatusFromState`, `recordCount`, `expectedRecords` (just `annual_record_requirement`, not `#certificationExpectedRecords`), `recordsComplete` from `#certificationRecordsComplete`, `cropIds`, transition/audit chance, `feeCentsPerAcre`, `premiumPct` and `enablingTool: recordsComplete ? get_certifications : log_certification_record`.
4. **Certification read tool.** `get_certifications` (lines 390-507) publishes program terms plus per-application `status`, `daysRemaining`, `premiumPct`, `unreachableThisRun`, `recordCount`, `expectedRecords`, `recordsComplete`, `lastAuditYearIndex`, `lastAuditPassed`, `lastAuditSkipped`, a 365-day `auditSchedule` and `enablingTool` (only `log_certification_record` or `get_certifications`).
5. **Alerts and deadlines.** `src/farmbench/engine/observe-alerts.ts#namedDeadlines` (lines 759-782) adds a certification expiry only when `expiresAt` exists (it is never written), and a `certification_reinstatement` deadline whenever `suspendedUntilDay` exists - using the **current** `yearIndex`/`day` as the due date, so `daysUntil` is always 0. The transition-completion deadline (lines 1044-1060) is emitted only for `organic_transitional`. No deadline or alert fires for the annual record requirement of a certified application.
6. **Compliance requirement row.** `src/farmbench/engine/compliance.ts#complianceRequirements` (lines 972-990) publishes a `certification:<id>` row on every `get_nmp_status` call, using the stored `application.status` and `dueDay = suspendedUntilDay ?? expiresAt.day ?? startedAt.day`, with `reinstate_certification`/`log_certification_record`/`apply_certification` by stored status. After a suspension lapses the stored status is still `suspended`, so the row points at reinstatement even though the derived status is already certified.
7. **Audit schedule.** `seededAuditSchedule` (`tools/registry/certification.ts` lines 42-74) evaluates the same draw as the sale audit for all 365 days of the current year and returns the firing days with `bookable: false`, `seedBound` and `nextDay`.

## Evidence matrix

| Claim | Authority | Evidence class | Result |
|---|---|---|---|
| Card discloses status, terms, products, records, grazing herds, pasture, eligibility | `#grassFedCertificationView` | source-verified | pass |
| Card is reachable in observation | `observe.ts` lines 5340, 6049 | source-verified | pass |
| Card states unmodelled limits instead of implying them | `notModelled` | source-verified | pass |
| Sales slice derives `recordsComplete` and next tool | `#buildSalesObservationSlices` | source-verified | pass |
| Enrolled acres and fee paid are disclosed | absent from card and `get_certifications` | source-verified | fail (GFA-12) |
| Suspended application names `reinstate_certification` | `get_certifications.enablingTool` | source-verified | fail (GFA-12) |
| Reinstatement deadline is the suspension end | `namedDeadlines` lines 772-781 | source-verified | fail (GFA-13) |
| Annual record due is surfaced | no alert/deadline | source-verified | fail (GFA-04) |
| Requirement row reflects derived status | `complianceRequirements` | source-verified | fail (GFA-16) |

## Findings

- **GFA-12 (Low)** - the grass-fed card and `get_certifications` omit enrolled acres, the fee actually paid, the next audit day and an enabling tool; a suspended application is never pointed at `reinstate_certification`.
- **GFA-13 (Low)** - the certification reinstatement deadline is emitted with the current day as its due date.
- **GFA-16 (Low)** - the `get_nmp_status` certification row is permanent for the year and reads stored status/start day instead of derived status and record state.
- **GFA-04 (High, stage 3)** - no alert names the new-year record requirement.
