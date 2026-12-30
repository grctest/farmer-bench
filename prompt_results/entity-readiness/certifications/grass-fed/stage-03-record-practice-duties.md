# Stage 3 — Record and practice duties

## Verdict

**Partially functional** (source-verified; runtime not re-probed). Records persist and gate the premium, and the rejection is specific and non-destructive, but the advertised expected-record count lags the completeness rule at a crop-year boundary (CER-14) and the annual reset has no grace period (CER-15).

## Scope

Verify that pasture/grazing records must persist for audit, that records survive audit through `certificationRecordsComplete`, and that a missing record produces a specific, non-destructive consequence with an actionable next tool.

## Evidence matrix

| Claim | Evidence (file#symbol) | Class |
|---|---|---|
| `log_certification_record` is one visible entry, phase `M/A/E`, domain `certification` | `certificationToolEntries` order 76; `availableToolsForState` | source-verified |
| Schema admits `applicationId`/`application_id`/`id`, `fieldId`/`field_id`, `herdId`/`herd_id`, `kind`/`recordKind`/`record_kind`, `day`, `yearIndex`/`year_index` | `log_certification_record.inputSchema` | source-verified |
| A bare record is refused: without field/herd and kind, handler returns `VALIDATION_ERROR` (no counter bump) | handler; `#certificationRecordHasEvidence` | source-verified |
| Evidence must reference an existing field/herd and completed work on or before the declared day | `#certificationEvidenceCorroborated` (herd `procedures` match `yearIndex`+`day`; field completed `workOrders` match `dueDay`+`dueYearIndex`) | source-verified |
| Accepted record is persisted on the application and `recordCount` increments | `#recordCertificationPractice` | source-verified |
| `grass_fed` requires one dated record per certified year (`annual_record_requirement: 1`) | catalog row; `#certificationRecordsComplete` | source-verified |
| `certificationRecordsComplete` checks that every year from `startedAt.yearIndex` to `clock.yearIndex` has `annual` valid records | `#certificationRecordsComplete` | source-verified |
| `log_certification_record` responds with `recordCount` and `recordsComplete` | handler | source-verified |
| `get_certifications` reports `recordCount`, `expectedRecords`, `recordsComplete`, and `enablingTool: 'log_certification_record'` when certified-and-incomplete | `get_certifications` handler | source-verified |
| Sales observation derives `recordsComplete` and the enabling tool from `certificationRecordsComplete` | `#buildSalesObservationSlices` (`credentials.certifications[].enablingTool`) | source-verified |
| Missing records withhold the premium (no sale cash) and emit `CERTIFICATION_PREMIUM_WITHHELD` | `#resolveCertificationSale`; sale handlers set `enablingTool: 'log_certification_record'` | source-verified |
| Missing records can be caught by the seeded audit: suspension + `certification_fraud` violation | `#auditCertificationsNight`; `#certificationAuditDecision` | source-verified |
| Committed unit evidence for the record gate | `tests/unit/engine/wave-i-certifications-programs.test.ts` ("a sale without certification records pays no premium…") | committed-artifact |

## End-to-end trace

| Link | Detail | Class |
|---|---|---|
| Tool/action | `log_certification_record` (order 76, phase `M/A/E`) | source-verified |
| Schema | closed; aliases listed above | source-verified |
| Registration | `certificationToolEntries[1]`; single entry; not placeholder | source-verified |
| Availability | phase gate only; no prerequisite | source-verified |
| Handler | `log_certification_record.invoke` | source-verified |
| Engine mutation | `#certificationEvidenceCorroborated` → `#recordCertificationPractice` | source-verified |
| Scheduler/Night | `#auditCertificationsNight` (called from `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight`) consumes `#certificationRecordsComplete` | source-verified |
| Persisted state | `applications[].records[]` (`fieldId`/`herdId`, `kind`, `day`, `yearIndex`), `applications[].recordCount` | source-verified |
| Invariants | `#assertCertifications` bounds records ≤ 2000/application and validates each record's day/year/kind/ref; runs each tick | source-verified |
| Observation/alert | `get_certifications` (recordsComplete, expectedRecords, enablingTool); `grassFedCertification.records/recordsComplete`; withheld-premium notice | source-verified |
| Ledger/NAV | recording itself posts nothing; the premium is settled at the sale (stage 4) | source-verified |
| Key symbols | `#recordCertificationPractice`, `#certificationRecordsComplete`, `#certificationEvidenceCorroborated`, `#certificationExpectedRecords` | source-verified |

## Ceiling/level notes

- `certificationRecordsComplete` requires a valid record in **each** year from the enrolment year through the current `clock.yearIndex`. A record from year 0 therefore does not carry year 1.
- The `certificationEvidenceCorroborated` field branch uses a completed work order's `dueDay`/`dueYearIndex`, not its completion day; the herd branch uses a routine husbandry procedure's `yearIndex`/`day` (e.g. `manage_livestock` routine procedure). A grazing move alone does not corroborate a record (stated in the observation's `notModelled`).
- A missing record has two distinct, specific consequences:
  - **Sale (non-destructive to status unless caught):** premium is withheld (0%), the sale still settles at the uncertified price, and a `CERTIFICATION_PREMIUM_WITHHELD` notice names the application ids and the withheld percentage.
  - **Seeded audit (destructive):** if the per-application-year draw fires, `#suspendCertification` sets `status='suspended'` for 365 days, records a `certification_fraud` violation and a 50,000 c fine; the sale response points at `log_certification_record`, and the deadline wall points at `reinstate_certification`.
- A missed record never mints cash: no premium is paid, and the audit can only debit.

## Defects in this stage

- **CER-14 (Medium):** `#certificationExpectedRecords` computes `max(1, floor((ordinal(now) − ordinal(start)) / 365) − transition_years + 1) × annual`, so the day after a crop-year boundary it still reports `1` while `#certificationRecordsComplete` already requires records for both years. `get_certifications`, the grass-fed card and the audit packet all advertise the stale target.
- **CER-15 (Medium):** there is no grace window at the crop-year rollover: `#certificationRecordsComplete` demands a record for the new `yearIndex` from day 1, and the seeded annual audit draw can fire that first night and suspend an otherwise timely claim before any day-1 corroborating work exists.
