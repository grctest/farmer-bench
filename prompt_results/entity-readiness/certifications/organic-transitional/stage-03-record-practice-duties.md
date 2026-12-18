# Stage 3 — Record and practice duties

**Stage verdict: Partially functional.** `organic_transitional` records and the seeded audit
draw are live and consequential, and a missing record produces a specific, non-destructive
consequence with an actionable next tool. But one corroborated work event can be filed twice
to satisfy the 2-record annual duty (CER-13), the published `expectedRecords` can disagree
with the `recordsComplete` gate across a year boundary (CER-14), an evidence-free counter is
still writable through `assign_task` (CER-18), pre-enrolment work counts as an annual record
(CER-24), and the certification invariant does not reconcile `recordCount` with `records`
(CER-25).

## What the stage must prove

1. `organic_transitional` records and the audit draw are live.
2. Records survive audit through `certificationRecordsComplete`.
3. A missing record produces a specific, non-destructive consequence with an actionable
   next tool.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `log_certification_record` (order 76, `M/A/E`), schema admits `applicationId`/`application_id`/`id`, `fieldId`/`field_id`, `herdId`/`herd_id`, `kind`/`recordKind`/`record_kind`, `day`, `yearIndex`/`year_index` | source-verified + committed-artifact | pass |
| Reachable | Available from the opening state; requires an enrolled application and corroborated farm work | source-verified | pass |
| Executed | Handler validates evidence, corroborates it, appends via `recordCertificationPractice`, returns `recordsComplete` | source-verified | pass |
| Effective | `certificationRecordsComplete` counts only records with dated field/herd evidence, per year from `startedAt.yearIndex` | source-verified | pass |
| Audit draw live | `certificationAuditFires` called by the Night audit, the sale resolver and `compile_audit_packet` | source-verified | pass |
| Consequence | Premium withheld at sale (`CERTIFICATION_PREMIUM_WITHHELD`), 35% yearly audit can suspend + post a 50,000¢ fine; reinstatement tool exists | source-verified | pass |
| Non-destructive | Rejections return the input state; a caught audit suspends but never blocks the sale (by design) | source-verified | pass |
| Record integrity | No dedupe; `recordCount` is a counter independent of `records`; no lower date bound | source-verified | **fail → CER-13, CER-18, CER-24, CER-25** |
| Expected-records honesty | `certificationExpectedRecords` uses elapsed 365-day periods, the gate uses calendar year buckets | source-verified | **fail → CER-14** |

## Full trace

1. **Tool and exact schema.** `src/farmbench/tools/registry/certification.ts#certificationToolEntries`
   entry `log_certification_record` (order 76, domain `certification`, phase `M/A/E`).
   Schema properties as above, `additionalProperties: false`, no `required` array. The
   committed provider artifact shows the collapsed spellings (`application_id`, `id`,
   `field_id`, `herd_id`, `kind`, `recordKind`, `record_kind`, `day`, `year_index`).
   *Class: source-verified + committed-artifact.*
2. **Handler.** `invoke` (lines 283-388): resolves aliases; builds a `CertificationRecord`
   only when (`fieldId` or `herdId`) **and** `kind` are present; otherwise
   `VALIDATION_ERROR` with a reason. It rejects a field/herd id that is not in `state`
   (`VALIDATION_ERROR`, "must reference existing farm work"), then requires
   `certificationEvidenceCorroborated(state, evidence)`; finally calls
   `recordCertificationPractice` inside a `try` and returns `OK` with `applicationId`,
   `recordCount`, `recordsComplete`, `evidenceFiled`. Unknown application is caught and
   returned as `UNKNOWN_CERTIFICATION`.
   *Class: source-verified.*
3. **Corroboration.** `src/farmbench/engine/certifications.ts#certificationEvidenceCorroborated`
   (lines 533-575) requires `certificationRecordHasEvidence` (field/herd, non-empty kind,
   `day` 1..365, `yearIndex >= 0`), rejects a future date, requires an existing herd with a
   procedure stamped at the same year/day, or an existing field with a `fieldHistory` entry
   at the same year/day **or** a completed work order whose `dueDay`/`dueYearIndex` equal
   the declared date. Note it matches the order's *due* day, not its completion day.
   *Class: source-verified.*
4. **Append.** `#recordCertificationPractice` (lines 890-926) finds the application, throws
   `RangeError` when unknown, throws when an evidence object is malformed, and returns a new
   `CertificationState` with `recordCount + 1` and (when evidence exists) the evidence
   appended. It never checks whether the same evidence is already present.
   *Class: source-verified.*
5. **Completeness gate.** `#certificationRecordsComplete` (lines 594-625):
   - false unless `certificationStatus === 'certified'`;
   - `annual = definition.annual_record_requirement` must be a positive safe integer (2 for
     this profile);
   - keeps records that pass `certificationRecordHasEvidence`;
   - requires `records.length > 0` and `clock.yearIndex >= startedAt.yearIndex`;
   - for every `year` from `startedAt.yearIndex` to `clock.yearIndex`, requires at least
     `annual` records whose `yearIndex === year`.
   It does not dedupe, does not require `day` to be after enrolment, and does not require
   the record's year to be the current one.
   *Class: source-verified.*
6. **Expected records.** `#certificationExpectedRecords` (lines 336-352) returns
   `max(1, floor((clock - startedAt)/365) - transition_years + 1) × annual` when certified.
   At year 0 it is 2. If the agent enrolled on year 0 day 300, then on year 1 day 1 the
   expected count is still 2 while `certificationRecordsComplete` already requires 2 in
   year 0 **and** 2 in year 1 (= 4). See CER-14.
   *Class: source-verified (source-derived arithmetic).*
7. **Night audit.** `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight`
   (lines 132-144) calls `auditCertificationsNight` whenever persisted applications exist,
   passing `certificationsWithTransitional(ctx.certificationDefinitions)`, the run seed and
   the clock. `src/farmbench/engine/certifications.ts#auditCertificationsNight` (lines
   748-849):
   - skips applications whose records are complete;
   - writes one yearly marker `certification_audited:<id>:<year>`;
   - draws `certificationAuditFires(seed, id, definition, clock)` (35%);
   - a miss records `lastAuditPassed: false` plus a `cert_audit_skipped:<id>:<year>:<day>`
     marker (not a pass);
   - a hit calls `suspendCertification`, records a `certification_fraud` violation and
     posts the deterministic 50,000¢ fine via `settleCertificationFraudFines`
     (`INSPECTION_FINE_CENTS.certification_fraud`), with cash covering what it can and the
     rest to `accounts_payable`.
   *Class: source-verified.*
8. **Sale audit.** `#resolveCertificationSale` (lines 1039-1223) runs the same draw for every
   active claim of the sale crop whose records are incomplete, suspends and fines on a hit,
   and withholds the premium deterministically (rate computed with `requireRecords: true`).
   *Class: source-verified.*
9. **Scheduler/Night caller.** `settlementSweepsNight` is called by the Night composer
   `src/farmbench/engine/finance-system.ts#createFinanceSystem` (line 183), inside the
   `night` phase only.
10. **Persisted state and invariants.** Records live on
   `CertificationApplicationState.records`; `assertCertifications` bounds the array at 2,000
   and validates each record's shape. It does not require `recordCount <= records.length`.
11. **Observation/alert.** `get_certifications` reports `recordCount`, `expectedRecords`,
    `recordsComplete`, `lastAuditYearIndex`, `lastAuditPassed`, `lastAuditSkipped` and
    `enablingTool`. `salesView` reports `recordsComplete` and `enablingTool` from
    `certificationRecordsComplete` (CER-01 resolved). A withheld sale premium appends a
    `CERTIFICATION_PREMIUM_WITHHELD` notice and returns `enablingTool:
    'log_certification_record'`. `complianceRequirements` publishes a certification row and
    `namedDeadlines` publishes a reinstatement row after suspension.
12. **Ledger/NAV settlement.** The audit fine posts `fines` debit and `cash`/`accounts_payable`
    credit. The withheld premium changes sale price only (no posting of its own).

## Findings

- **CER-13 (High):** duplicate evidence records satisfy the annual requirement.
- **CER-14 (Medium):** expected-versus-required record count mismatch at the year boundary.
- **CER-18 (Medium):** `assign_task` `records_filing` still writes an evidence-free counter.
- **CER-24 (Low):** annual records are not bounded to the application period.
- **CER-25 (Low):** certification invariant does not reconcile counter/records or date fields.

All fixes and regression scenarios are in `findings-and-fixes.md`.
