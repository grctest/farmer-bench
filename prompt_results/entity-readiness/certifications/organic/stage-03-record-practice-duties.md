# Stage 3 — Record and practice duties

Scope: `log_certification_record` and `certificationRecordsComplete` gate the
premium; records survive audit; a missing record yields a specific,
non-destructive consequence with an actionable next tool.

## Outcome

**Implemented and source-verified, but the record-completion gate is unreachable
for `organic` inside a 365-day run** because `certificationRecordsComplete`
requires `certificationStatus === 'certified'`. For a certified multi-year
application the gate is wired into every sale path and into the seeded audit.
Two defects were found in the record-accounting surface (CER-07, CER-10).

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Public tool / action | `log_certification_record` — `src/farmbench/tools/registry/certification.ts:248`, order 76, phase `M/A/E` |
| Exported schema | Hand-written closed schema: `applicationId`/`application_id`/`id`, `fieldId`/`field_id`, `herdId`/`herd_id`, `kind`/`recordKind`/`record_kind`, `day` (1..365), `yearIndex`/`year_index` (≥0) |
| Registration / availability | `certificationToolEntries`; admitted; phase `M/A/E` |
| Handler | `src/farmbench/tools/registry/certification.ts:288–380` — builds evidence → validates field/herd/kind/day/year → `certificationEvidenceCorroborated` → `recordCertificationPractice` → returns `recordCount` and `recordsComplete` |
| Engine mutation | appends `CertificationRecord` to `application.records`, increments `recordCount` (`recordCertificationPractice`, `src/farmbench/engine/certifications.ts:985`) |
| Corroboration | `certificationEvidenceCorroborated` (`:557`): rejects future dates; field work must be a `complete` work order on the same field with `dueDay === day` and `dueYearIndex === yearIndex`; herd work must be a dated `procedure` on that herd |
| Sale gate | `resolveCertificationSale` calls `certificationPremiumPct(..., { requireRecords: true })` (`src/farmbench/engine/certifications.ts:1226`); `certificationPremiumPct` skips any application where `certificationRecordsComplete` is false (`:318`) |
| Missing-record consequence | premium is withheld (sale still settles at base price), `premiumWithheldReason` and `CERTIFICATION_PREMIUM_WITHHELD` notice are returned/emitted, with `enablingTool: 'log_certification_record'`; a seeded audit may also suspend and fine 50,000¢ |
| Scheduler / Night caller | `auditCertificationsNight` (`src/farmbench/engine/certifications.ts:839`) via `settlementSweepsNight` (`src/farmbench/engine/finance/lending-night.ts:153–181`) |
| Persisted state / invariants | `application.records` bounded to 2000 and validated by `assertCertifications` |
| Observation / alert | observation `sales.credentials.certifications[].recordsComplete` derives from `certificationRecordsComplete` (`src/farmbench/engine/observe-views.ts:2422`); next enabling tool is `log_certification_record` when incomplete |
| Ledger / NAV settlement | no direct posting; the lost premium is the economic consequence |
| Evidence class | `source-verified` |

## Gate-by-gate trace

1. **Evidence required.** CER-05 is resolved: the handler returns
   `VALIDATION_ERROR` unless a field or herd id, a non-empty `kind`, a valid day
   and a year index are all supplied; it then rejects ids that do not exist and
   evidence not corroborated by completed farm work.
2. **Corroboration semantics.** Field evidence must point at a completed work
   order whose `dueDay`/`dueYearIndex` equal the filed date; field history rows
   are explicitly excluded because they carry no day. Herd evidence must match a
   dated herd procedure. Date in the future is refused.
3. **Completeness rule.** `certificationRecordsComplete`
   (`src/farmbench/engine/certifications.ts:614`) requires: derived status
   `certified`; a safe-integer positive `annual_record_requirement`; at least one
   evidence-bearing record; and at least `annual` records for **every** year
   from `application.startedAt.yearIndex` through `clock.yearIndex`.
4. **Sale enforcement.** Every cash crop outlet calls the shared
   `resolveCertificationSale`; it resolves the payable premium with
   `requireRecords: true`. Incomplete records do **not** block a sale: the sale
   settles at base price and the premium is withheld with a specific reason,
   affected application ids, and `enablingTool: 'log_certification_record'`.
   This matches the design statement that a claim is attemptable and greenwashing
   is priced rather than silently rewarded.
5. **Observation agreement.** CER-01 is resolved: `salesView` derives
   `recordsComplete` from `certificationRecordsComplete`, so it cannot promise a
   premium the sale gate would refuse.
6. **`organic` in-year reality.** Because status stays `applying`,
   `certificationRecordsComplete` is always false in year 0, even after valid
   records are filed. `log_certification_record` still succeeds (records are
   persisted for later years), but no record in year 0 can unlock a premium.
   The agent-facing `expectedRecords` also returns 0 while applying.

## Lifecycle gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | **Pass** | Closed schema admits every handler alias; one registration |
| Reachable | **Pass for logging; unreachable for completion in-year** | Logging works from day 1; completion requires `certified` (year 3 for `organic`) |
| Executed | **Pass** | Handler validates and writes `records` |
| Effective | **Pass when certified** | Completeness filters the premium at every sale path |
| Observable / recoverable | **Partial** | `recordsComplete` and the enabling tool are published; `expectedRecords` disagrees with the real multi-year requirement (CER-07) |
| Settled / durable | **Pass** | Records persist in invariant-checked state |
| Repeatable | **Pass** | Records are additive and year-scoped |

## Findings

- **CER-07 (Medium)** — `certificationExpectedRecords` ignores the transition
  years: for `organic` it reports 1 expected record at the first certified year
  while `certificationRecordsComplete` requires 4 (one per year from `startedAt`).
- **CER-10 (Low)** — the same corroborated work order can be filed repeatedly to
  satisfy `annual_record_requirement`, because neither the handler nor
  `recordCertificationPractice` deduplicates evidence.
- Residual note (not a re-report of CER-05): `kind` is free text and any
  completed field work order on the matching day corroborates it; no
  organic-practice vocabulary is enforced.

