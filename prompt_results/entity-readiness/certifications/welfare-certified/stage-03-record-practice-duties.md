# Stage 3 — Record and practice duties

## Scope

Verify welfare records survive audit through `certificationRecordsComplete`,
that a missing record has a specific non-destructive consequence with an
actionable next tool, and that `recordWelfareReputation` moves processor
standing on delivery.

## Stage verdict

**Partially functional** (source-verified). The record/evidence/audit loop is
live and consequential; the annual-record readout and alert path are incomplete
(**CER-03**, **CER-07**), the withheld-premium notice names the wrong tool
(**CER-14**), and duplicate evidence is counted (**CER-12**).

## Evidence matrix

| Claim | Evidence | Anchor |
|---|---|---|
| `log_certification_record` exists (order 76, phase `M/A/E`) with aliases and requires field/herd + kind + day + yearIndex | source-verified | `src/farmbench/tools/registry/certification.ts#log_certification_record` |
| Missing evidence → `VALIDATION_ERROR` with specific reason; no state change | source-verified | `log_certification_record.invoke` |
| Unknown field/herd reference → `VALIDATION_ERROR`; no state change | source-verified | `log_certification_record.invoke` |
| Evidence must be corroborated: declared day/year not in future; herd evidence needs a dated `procedures` row on that herd; field evidence needs a completed work order on that day/year | source-verified | `src/farmbench/engine/certifications.ts#certificationEvidenceCorroborated` |
| A live tool writes dated herd procedures (welfare evidence): routine husbandry (`tag_id` fits `layer`) | source-verified | `src/farmbench/engine/routine-husbandry.ts#applyRoutineProcedure`; `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#routineProcedureHusbandry` |
| Accepted record is appended to the application and increments `recordCount` | source-verified | `src/farmbench/engine/certifications.ts#recordCertificationPractice` |
| Record completeness: certified status + ≥ 1 evidenced record in every `yearIndex` from `startedAt.yearIndex` to `clock.yearIndex` (welfare requires 1/yr) | source-verified | `certificationRecordsComplete` |
| Complete records survive the Night audit (skipped) | source-verified | `auditCertificationsNight` (`if (certificationRecordsComplete(...)) continue`) |
| Night audit is live from the Night pipeline | source-verified | `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` → `auditCertificationsNight` |
| Audit draw is a single seeded annual chance, not a daily re-roll, and its outcome is persisted | source-verified | `certificationAuditFires`, `certificationAuditDecision`, `withCertificationAuditMarker` |
| Caught fraud suspends (365 days), records a `certification_fraud` violation and fines 50,000c (cash + payable) | source-verified | `suspendCertification`, `recordViolation`, `settleCertificationFraudFines`, `INSPECTION_FINE_CENTS.certification_fraud` |
| A missed record with a missed audit draw still withholds the premium for the sale, with a `CERTIFICATION_PREMIUM_WITHHELD` notice naming the application | source-verified | `resolveCertificationSale` |
| Recovery: `reinstate_certification` lifts a suspension for a fee | source-verified | `src/farmbench/tools/registry/compliance.ts#reinstate_certification` |
| `recordWelfareReputation` is called on every processor delivery with the state-derived welfare score, and processor standing is read back | source-verified | `src/farmbench/tools/registry/markets.ts` (`send_to_processing`); `src/farmbench/engine/reputation.ts#recordWelfareReputation`, `#recordProcessorStanding` |
| `certificationRecordsComplete` is the sale gate and the observation gate | source-verified | `resolveCertificationSale`, `get_certifications`, `buildSalesObservationSlices`, `welfareCertificationView` |
| Missing record has no due-date alert; welfare card has no next tool | source-verified | `observe-alerts.ts`; `welfareCertificationView` — **CER-07** |
| Withheld notice maps to `apply_certification` (dead end when enrolled) | source-verified | `observe-alerts.ts#NOTICE_TOOL_BY_CODE` — **CER-14** |
| Duplicate identical evidence rows count | source-verified | `recordCertificationPractice` — **CER-12** |
| `expectedRecords` disagreement across the year boundary | source-verified | `certificationExpectedRecords` vs `certificationRecordsComplete` — **CER-03** |

## Full trace

- **Public tool / schema**: `log_certification_record` (order 76, domain
  `certification`, phase `M/A/E`). Schema admits `applicationId`/`application_id`/`id`,
  `fieldId`/`field_id`, `herdId`/`herd_id`, `kind`/`recordKind`/`record_kind`,
  `day`, `yearIndex`/`year_index`.
- **Handler**: normalizes aliases, builds evidence, validates existence and
  corroboration, calls `recordCertificationPractice`, recomputes
  `certificationRecordsComplete` for the response.
- **Engine mutation**: appends a `CertificationRecord` to
  `extendedSystems.certifications.applications[i].records` and increments
  `recordCount`.
- **Night caller**: `settlementSweepsNight` → `auditCertificationsNight`
  (runs whenever `certifications.applications.length > 0`). Seeded decision is
  resolved once per application-year and stamped as
  `certification_audited:<id>:<year>:fired|skipped` in
  `programsState.applications`.
- **Welfare reputation**: `send_to_processing` calls
  `recordWelfareReputation(settledState, herd.id, welfare.score)`; the helper
  moves the processor counterparty standing (+1..+3 at ≥ 50 score, or
  −max(1, round((50-score)/10)) below) and the handler reports
  `processorStandingBefore`/`processorStandingAfter` from `getBuyerStanding`.
- **Persisted state and invariants**: `records` bounded to 2,000 and field
  validated by `assertCertifications`; audit markers in
  `programsState.applications` validated by `assertProgramsState`.
- **Observation / alert**: `get_certifications` (`recordCount`,
  `expectedRecords`, `recordsComplete`, `lastAuditYearIndex`,
  `lastAuditPassed`, `lastAuditSkipped`, `enablingTool`);
  `sales.certifications[]`; `welfareCertification.recordsComplete`.
- **Ledger / NAV**: record-filing tool posts nothing; the audit fine posts to
  `fines` against cash/accounts payable; routine husbandry evidence posts its
  own veterinary cost.
