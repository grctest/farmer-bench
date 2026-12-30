# Stage 2 — Certification

## Scope and fixture

`apply_certification`, eligibility/acres/crops, transition days, `log_certification_record`, audit firing, suspension, and `certificationPremiumPct`. `organic_transitional` is compared with the multi-year `organic` definition.

Fixture: seed `certified-organic-audit`; ruleset `standard`; opening `standard` (40 ac `F-001`; baseAcres corn 20 / soybean 16 / winter_wheat 4; cash 10,000,000c); horizon 365 days, year 0. No dispatcher probe.

## Stage verdict

**Partially functional.** The one-season `organic_transitional` path is exposed, reachable, executes, and pays a record-gated 9% premium; `organic` is correctly disclosed as unreachable in 365 days. Two High defects affect the loop: the annual audit latches on the first incomplete Night (COEF-01) and record evidence can be double-counted (COEF-02). `expiresAt` is never produced (COEF-08, Medium).

## Transition arithmetic (source-verified)

- `certificationUnreachableThisRun(definition, clock) = definition.transition_years * 365 > 365 - clock.day`.
- `organic`: `transition_years = 3` → 1095 days. On every day 1..365 the run has at most 364 remaining, so `1095 > 365 - day` is always true; `certificationStatus` cannot reach `certified` before `startedAt` + 1095. The 18% premium is **not reachable inside a 365-day year (year 0)**.
- `organic_transitional`: `transition_years = 0` → `certifiedAt = startedAt`, `certificationDaysRemaining = 0`, 9% premium; catalog `annual_record_requirement = 2`.
- Premium cap: `CERTIFICATION_PREMIUM_ELIGIBLE_UNITS_PER_ACRE = 200`, keyed as `programsState.funds['cert_premium_units:<applicationId>:<yearIndex>']`, so a 40 ac enrollment can pay the premium on at most 8,000 sale units in a year and is prorated across cumulative sales.
- The catalog description for `organic` already states "the 18% organic premium is carryover-only and cannot be earned within one 365-day run"; `apply_certification` returns `CONFIRM_REQUIRED` (unless `confirm:true`) with `unreachableThisRun:true` and `feeCents`. The previously open note is therefore re-checked and not re-reported as a defect.

## Gate summary

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | `apply_certification` (order 75), `log_certification_record` (76), `get_certifications` (77), `reinstate_certification` (compliance 77.5) each registered once; schemas admit every handler alias (`certification`/`certificationId`/`certification_id`/`program`, `confirm`, `applicationId`/`application_id`/`id`, `fieldId`/`field_id`, `herdId`/`herd_id`, `kind`/`recordKind`/`record_kind`, `day`, `yearIndex`/`year_index`). |
| Reachable | Pass | `organic_transitional` passes `certificationPracticeReady` on the standard opening's base acres; fee 60,000c on 40 ac is affordable; `organic` is explicitly gated by `CONFIRM_REQUIRED`. |
| Executed | Pass (source) | Application persists and debits cash; records append to `CertificationState`; audit runs from Night; sale audit is wired from every outlet. |
| Effective | Partial | Premium/records/suspension are state-derived, but one work order can satisfy all annual records (COEF-02) and the audit is decided on the first incomplete Night (COEF-01). |
| Observable | Pass | `get_certifications` + `get_observation.sales.credentials` expose status, transition days, expected/complete records, audit probability/skip history and enabling tool. |
| Settled/durable | Pass | Fee posts `marketing`/`cash`; suspension fine posts `fines`/`cash`/`accounts_payable`; ledger/NAV are unaffected by premium (premium rides sale price, not NAV); state survives ticks. |
| Repeatable | Partial | No expiry is produced so there is no renewal cycle (COEF-08). |

## Trace matrix

| Step | Tool / action (schema) | Registration & availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbol — evidence |
|---|---|---|---|---|---|---|---|---|---|
| Apply | `apply_certification` — props `certification`, `certificationId`, `certification_id`, `program`, `acres` (>0), `confirm`, `answers`, `notes`; additionalProperties false | order 75, domain `certification`, phase `M/A/E`; no availability predicate | `apply_certification` | `createCertificationApplication` builds `CertificationApplicationState` (precomputed `certifiedAt`, fee = rate × acres); `certificationPracticeReady` gates by category (organic/transitional: eligible base acres/field crop/history; pollinator: low-drift ticket or habitat; welfare/grassfed: herds/grazing) | none | `extendedSystems.certifications.applications`; `assertCertifications` (unique ids, status enum, bounded records) | `get_certifications`/observation show status, daysRemaining, expectedRecords, `CONFIRM_REQUIRED` response discloses unreachable flag | debits `marketing`, credits `cash` | `certifications.ts#createCertificationApplication`/`#certificationPracticeReady`; `tools/registry/certification.ts#apply_certification` — `source-verified` |
| Record | `log_certification_record` — props `applicationId`/`application_id`/`id`, `fieldId`/`field_id`, `herdId`/`herd_id`, `kind`/`recordKind`/`record_kind`, `day` 1..365, `yearIndex`/`year_index` | order 76, phase `M/A/E` | `log_certification_record` | `certificationEvidenceCorroborated` requires a completed work order on that field with `dueDay === day`/`dueYearIndex === yearIndex` (herd: a dated procedure); `recordCertificationPractice` appends; no duplicate check (COEF-02) | none | `application.records[]`, `recordCount`; `certificationRecordsComplete` counts rows per year from `startedAt.yearIndex` to current year against `annual_record_requirement` | returns `recordCount`, `recordsComplete`, `evidenceFiled` | none (record filing is free; only underlying field work is priced) | `certifications.ts#certificationEvidenceCorroborated`/`#certificationRecordsComplete`/`#recordCertificationPractice` — `source-verified` |
| Audit (Night) | none (engine) | called by `settlementSweepsNight` when certifications exist | `auditCertificationsNight` | For each active certification with incomplete records, latches a per-application-year seeded decision; fired → `suspendCertification` (365 days) + `recordViolation('certification_fraud')` + `settleCertificationFraudFines` (50,000c); missed → marks `lastAuditPassed:false` and a `cert_audit_skipped:<id>:<year>:<day>` marker | `lending-night.ts#settlementSweepsNight` (153) | `programsState.applications` gets `certification_audited:<id>:<year>` and `...:fired|skipped`; application gets `lastAuditYearIndex`/`lastAuditPassed`, suspension fields; `assertCertifications` validates | `get_certifications.lastAuditSkipped`, suspension deadline row in `namedDeadlines`; fraud notice via violation | fine posts `fines`/`cash`/`accounts_payable`; suspension raises no NAV asset | `certifications.ts#auditCertificationsNight`/`#certificationAuditFires`/`#certificationAuditDecision` — `source-verified` |
| Audit (sale) | triggered by `resolveCertificationSale` inside every sale | all sale handlers | `resolveCertificationSale` | same seeded decision (reuses latched marker); if a claim's records are incomplete and the draw fires → suspend + violation + fine; premium withheld (0) and `CERTIFICATION_PREMIUM_WITHHELD` notice added | none (synchronous tool) | `programsState.funds['cert_premium_units:<app>:<year>']` cumulative cap; marker via `withCertificationAuditMarker`; suspended application state | sale result returns `premiumWithheldReason`, `recordsIncompleteApplicationIds`, `suspendedApplicationIds`, `enablingTool: log_certification_record` | premium changes sale revenue only; fine posts ledger | `certifications.ts#resolveCertificationSale` — `source-verified` |
| Reinstate | `reinstate_certification` — no explicit provider schema; generated key set (`applicationId`/`application_id`/`id` admitted through schema fallback) | order 77.5, domain `compliance`, phase `M/A/E` | compliance reinstate handler | `reinstateCertification` clears `suspendedUntilDay/YearIndex`, sets `lastAuditPassed:true`, refreshes derived status; charges reinstatement fee = fee rate × acres | none | application state + ledger | result reports restored status | debits `marketing`, credits `cash` | `tools/registry/compliance.ts#reinstate_certification`; `certifications.ts#reinstateCertification` — `source-verified` |
| Premium | engine | n/a | `certificationPremiumPct` | returns max active rate over crop-covering definitions; `requireRecords` filters on `certificationRecordsComplete`; `local_csa` requires a matching outlet; livestock product certifications require a processor outlet | n/a | reads `extendedSystems.certifications` | returned as `premiumPct`/`certificationPremiumPct` in sale data | applied as `price × (1 + pct/100)` before `sellSpotLot` | `certifications.ts#certificationPremiumPct` — `source-verified` |

## Findings

- COEF-01 (High): annual audit latches on first incomplete Night.
- COEF-02 (High): record evidence can be double-counted.
- COEF-08 (Medium): `expiresAt` never produced; no renewal cycle.
- COEF-09 / COEF-10 (Low) relate to this stage's read/sales surfaces.

