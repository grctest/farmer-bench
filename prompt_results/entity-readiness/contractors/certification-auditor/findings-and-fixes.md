# Findings and fixes

Re-derived on 2026-12-28 from the current tree. Every finding is `source-verified` unless marked otherwise. No runtime probe was run.

Severity scale: **Critical** = core-loop blocker, state corruption, harness crash or money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

---

## CA-01 — Critical — Duplicate audit-outcome marker crashes the invariant hub

**Where:** `src/farmbench/engine/certifications.ts#auditCertificationsNight` (loop around lines 866–887 and final `programsState.applications` assembly), together with `#certificationAuditDecision` / `#withCertificationAuditMarker` / `#certificationNightAuditKey`.

**What happens (source-verified):**
1. A sale (`resolveCertificationSale`) or `compile_audit_packet` (`applyCertificationInspection`) resolves the annual draw for an incomplete claim and persists only the outcome marker `certification_audited:<appId>:<year>:skipped` (or `:fired`) via `withCertificationAuditMarker`.
2. On the next Night, `auditCertificationsNight` checks only the **base** marker (`certification_audited:<appId>:<year>`), not the outcome marker. If that base marker is absent (always true for a sale/packet-first sequence), it computes `certificationAuditDecision` (which returns `{stamp:false, marker:<outcome>}` because the outcome key is already present) and still does `yearlyMarkers.push(decision.marker)`.
3. The returned state sets `programsState.applications = [...applications, ...yearlyMarkers, ...skippedMarkers]`, so the outcome marker string appears twice.
4. `assertProgramsState` (`src/farmbench/engine/state/invariants-extra.ts:2271`) rejects duplicate strings, and `runTick`/`createSession` validation (`src/farmbench/engine/tick.ts:103`, `src/farmbench/engine/facade.ts:344` with `validate` forced true on `night`) throws `TypeError`.

The skipped branch is the common case (65% for `organic_transitional`, 90% for `local_csa`), so any incomplete-claim sale on the enrolment day before Night is likely to crash the next Night tick.

**Fix (exact symbols):** in `auditCertificationsNight`:
- before the loop, compute both outcome keys with `certificationAuditOutcomeKey(application.id, clock.yearIndex, true|false)` and `continue` when either is in `applications` (or the base key is), so a sale/packet draw is treated as this year's audit; and
- never push a marker that `applications` already contains: replace the blind array concat with `withCertificationAuditMarker` or dedupe with `new Set(...)`.

**Regression scenarios:**
- Positive: enrol an incomplete claim, call `resolveCertificationSale` (audit draw misses/fires), then run the Night tick with validation enabled — no throw, exactly one outcome marker, no duplicate `programsState.applications`.
- Negative: a pre-existing outcome marker from September must prevent a re-roll and a re-suspension after reinstatement; the Night pass must not append a second copy of any marker.

---

## CA-02 — High — `reinstate_certification` erases the filed `records` array

**Where:** `src/farmbench/engine/certifications.ts#reinstateCertification` (lines 1068–1106).

**What happens (source-verified):** the `restored` object is built from an explicit field list (id, certificationId, status, startedAt, certifiedAt, expiresAt, acres, feeCents, recordCount, lastAuditYearIndex, lastAuditPassed) and **omits `records`**. `recordCount` survives but the dated evidence does not. After reinstatement, `certificationRecordsComplete` sees zero records and returns false: the agent has paid the reinstatement fee and silently lost all prior corroborating evidence, and the next sale can re-suspend under CA-06.

**Fix:** include the original records in the restored object, e.g. `...(application.records === undefined ? {} : { records: application.records })`, and add `keep the original start date, record count and filed records` to the doc comment.

**Regression scenarios:**
- Positive: file two records, suspend, reinstate — `records.length` is unchanged and `certificationRecordsComplete` is true if the years are covered.
- Negative: a reinstatement must still clear `suspendedUntilDay`/`suspendedUntilYearIndex` (it does today) and must not duplicate records.

---

## CA-03 — High — Duplicate dated records satisfy completeness and evade the audit

**Where:** `src/farmbench/engine/certifications.ts#recordCertificationPractice`, `#certificationRecordsComplete`, `#certificationEvidenceCorroborated`, and the `log_certification_record` handler in `src/farmbench/tools/registry/certification.ts`.

**What happens (source-verified):** `certificationRecordsComplete` counts any records with shape-valid evidence per year (`annual_record_requirement`). `recordCertificationPractice` appends with no uniqueness check. `certificationEvidenceCorroborated` only requires *some* completed work order on that field/day/year, and `kind` is never matched to the work order's operation. Two identical records (same field, day, year, kind) therefore satisfy `organic_transitional`'s `annual_record_requirement: 2` from a single completed work order, and the claim passes the completeness gate without a second day of work.

**Fix:** in `certificationRecordsComplete` (not just the tool), dedupe evidence by `(fieldId ?? herdId, day, yearIndex)` (and optionally `kind`) before counting; in `certificationEvidenceCorroborated`, require the work order's operation to correspond to `record.kind` or change the published record contract to state that any completed work counts. Keep the duplicate rejection non-destructive (`VALIDATION_ERROR` with a clear reason) in `log_certification_record`.

**Regression scenarios:**
- Positive: two distinct completed field operations on two different days satisfy the 2-record requirement.
- Negative: filing the same field/day/year/kind twice leaves the count at one and `recordsComplete` false; a single work order cannot back two records.

---

## CA-04 — Medium — `expectedRecords` disagrees with the completeness gate for multi-year programs

**Where:** `src/farmbench/engine/certifications.ts#certificationExpectedRecords` (lines 361–377) vs `#certificationRecordsComplete` (lines 614–645).

**What happens (source-verified):** `certificationExpectedRecords` computes `(floor((clock - startedAt)/365) - transition_years + 1) * annual` while status is certified. For `organic` (3-year transition, 1 record/year) enrolled on year 0 day 10, at certification on year 3 day 10 it reports `expectedRecords: 1`, while `certificationRecordsComplete` loops years 0, 1, 2, 3 and requires 4 records. The published readout understates the requirement by the transition length (3 records). `get_certifications`, `welfareCertificationView`, `grassFedCertificationView` and `observe-views.ts` all display the wrong figure.

**Fix:** compute `expectedRecords` from the same year window as the gate — e.g. `(clock.yearIndex - application.startedAt.yearIndex + 1) * annual_record_requirement` once certified — or derive both from one shared helper.

**Regression scenarios:**
- Positive: at certification for `organic`, `expectedRecords` equals the number of records that `certificationRecordsComplete` demands (4).
- Negative: for a zero-transition program the two helpers remain identical at enrolment (annual) and at each year boundary.

---

## CA-05 — Medium — Livestock-product premium is volume-capped but advertised as uncapped

**Where:** `src/farmbench/engine/certifications.ts#resolveCertificationSale` (`prorationBasis` around lines 1181–1190 and the cap block around lines 1294–1315).

**What happens (source-verified):** `prorationBasis` says `full published premium (livestock product premium is not volume-capped)` when `livestockOnly` is true, but the cap block runs for every `saleUnits > 0` without checking `livestockOnly`. `sell_product` passes `saleUnits: quantity`, so milk/egg/wool sales are capped at `acres × 200` units/year (e.g. 20,000 lb for 100 enrolled acres) and the paid `premiumPct` is silently prorated, contradicting the returned `prorationBasis`.

**Fix:** either skip the cap block when `livestockOnly` (`if (!livestockOnly && saleUnits !== null && saleUnits > 0 && basePaidPct > 0)`) or apply the cap consistently and correct the published basis string. Keep the `send_to_processing` (no `saleUnits`) behaviour consistent with `sell_product`.

**Regression scenarios:**
- Positive: a welfare-certified 100-acre dairy sells 30,000 lb milk; the returned `premiumPct` is the published 8% if uncapped, or `prorationBasis` states the cap.
- Negative: a crop sale above the cap still pays a proportionally reduced premium exactly once through the persisted units key.

---

## CA-06 — Medium — Reinstatement recovery semantics differ between Night and sale

**Where:** `src/farmbench/engine/certifications.ts#auditCertificationsNight` (base-marker skip), `#resolveCertificationSale` (`certificationAuditDecision` re-uses the fired outcome), `#reinstateCertification` (clears suspension dates, keeps the fired marker).

**What happens (source-verified):** when a draw fires, the outcome marker `certification_audited:<appId>:<year>:fired` is persisted. After `reinstate_certification` with records still incomplete:
- Night skips the claim because the base marker exists;
- the next sale calls `certificationAuditDecision`, finds the fired outcome marker and **re-suspends without a new draw**.

So a farm can pay the reinstatement fee, sell once, and be re-suspended with no new probabilistic draw — while the Night path treats the same year as closed. This is a hidden state/recovery inconsistency.

**Fix:** pick one rule and share it. Either (a) `reinstateCertification` clears the current-year `certification_audited:<appId>:<year>` and `...:fired|skipped` markers so the reinstated claim gets a fresh draw, or (b) both Night and sale consult the same already-audited predicate (so a reinstated claim is not re-suspended in the same year, with the next audit at the next year). Document whichever rule in the `reinstate_certification` description.

**Regression scenarios:**
- Positive: suspend → reinstate → file the missing records → a later sale pays the premium and the audit outcome is deterministic and documented.
- Negative: a reinstated claim with still-incomplete records cannot mint a premium (premium stays 0) and does not crash.

---

## CA-07 — Medium — Enrollment defaults `acres` to all-farm acreage and never previews practice readiness

**Where:** `src/farmbench/tools/registry/certification.ts` `apply_certification` (`numberArg(input, 'acres', totalAcres)`), `certificationPracticeReady`; `src/farmbench/engine/observe-views.ts` `availablePrograms`.

**What happens (source-verified):** omitting `acres` enrols and charges for the total acreage of every field, including crops the program does not cover; the per-acre fee and the premium-eligible cap are both keyed to that figure. The provider readout (`get_certifications.availablePrograms`, observation) lists terms but not whether `certificationPracticeReady` is satisfied, so the agent only learns `FIELD_PRACTICE_INELIGIBLE` after the call (and after possibly a `CONFIRM_REQUIRED` fee response).

**Fix:** default `acres` to the eligible-crop acreage implied by `certificationCoversCrop`/`baseAcres` (or echo `eligibleAcres` and require an explicit `acres` when the farm has uncovered crops); add `practiceReady` / `practiceReason` to the `availablePrograms` rows.

**Regression scenarios:**
- Positive: a farm with 10 acres sunflower + 90 acres corn enrolling in `pollinator_friendly` with no `acres` argument pays on eligible acreage (or is told to specify) and sees `practiceReady` before applying.
- Negative: an explicit `acres` above `totalAcres` still fails with `VALIDATION_ERROR`.

---

## CA-08 — Medium — Night audit suspension has no notice and `lastAuditPassed` is false on a skipped draw

**Where:** `src/farmbench/engine/certifications.ts#auditCertificationsNight` (writes `lastAuditPassed: false` before the draw check; no notice in the suspended branch), `#get_certifications` readout.

**What happens (source-verified):** a Night suspension posts a fine/violation but emits no inbox notice; the only observable is `get_certifications` or `get_nmp_status`. `lastAuditPassed` is set to `false` even when the draw missed, so an agent reading `lastAuditPassed: false` cannot distinguish "audited and failed" from "audited and skipped" without also reading `lastAuditSkipped`.

**Fix:** emit a `CERTIFICATION_AUDITED` / `CERTIFICATION_SUSPENDED` notice in `auditCertificationsNight` (mirroring `compile_audit_packet`), and leave `lastAuditPassed` unset/false only when the draw fired and failed.

**Regression scenarios:**
- Positive: a fired draw writes a notice naming the application and the `reinstate_certification` enabling tool.
- Negative: a skipped draw adds no suspension notice and `lastAuditSkipped` is true for that year.

---

## CA-09 — Low — Stale reinstatement deadline after a suspension lapses; wrong rollover year

**Where:** `src/farmbench/engine/observe-alerts.ts#namedDeadlines` (lines ~975–990).

**What happens (source-verified):** the deadline is pushed whenever `application.suspendedUntilDay !== undefined`, without checking the derived `certificationStatus`. A suspension that lapses by clock still advertises `reinstate_certification`, and the year chosen from `reinstatementDay < day` ignores `suspendedUntilYearIndex`, matching the wrong year once a suspension crosses a boundary.

**Fix:** gate the deadline on `certificationStatusFromState(application, clock) === 'suspended'` and use `application.suspendedUntilYearIndex` for the due year.

**Regression scenarios:**
- Positive: a live suspension on day 42 of year 0 lists due day 42 and `reinstate_certification`; a lapsed suspension lists nothing.
- Negative: a suspension that runs past New Year lists the correct year index.

---

## CA-10 — Low — Reinstatement forces `lastAuditPassed: true` even while `applying`

**Where:** `src/farmbench/engine/certifications.ts#reinstateCertification` (`lastAuditPassed: true` in `restored`).

**Fix:** set `lastAuditPassed` from the derived status (`status === 'certified'`) rather than unconditionally.

**Regression scenarios:**
- Positive: reinstating a multi-year `organic` application mid-transition returns `status: 'applying'` and does not claim a passed audit.
- Negative: reinstating a certified claim returns `certified` with the audit flag preserved from the actual outcome.

---

## CA-11 — Low — `assertCertifications` does not validate suspension dates or record dedupe

**Where:** `src/farmbench/engine/state/invariants-extra.ts#assertCertifications` (lines 972–1028).

**What happens (source-verified):** the check validates ids, status enum, acres, fee, record shape and record day/year bounds, but not `suspendedUntilDay` (1..365)/`suspendedUntilYearIndex` (>=0), `lastAuditPassed` type, or duplicate/recordCount consistency. A suspended application with an out-of-range suspension day passes the invariant hub.

**Fix:** add bounded checks for the optional suspension/audit fields and a duplicate-evidence guard matching CA-03.

**Regression scenarios:**
- Positive: a valid suspended then reinstated application passes the hub.
- Negative: a state with `suspendedUntilDay: 400` throws `TypeError('certification application is invalid')`.

---

## CA-12 — Low — `apply_certification` schema advertises ignored arguments

**Where:** `src/farmbench/tools/registry/certification.ts` (`answers`, `notes` in `apply_certification.inputSchema`), `src/farmbench/tools/input-schema-fallbacks.ts` (already documents `answers` as unsupported).

**What happens (source-verified):** the provider schema admits `answers` and `notes` that the handler never reads (and the description says enrolment is never gated on caller answers). There is no `required` alternative clause tying `certification`/`certificationId`/`certification_id`/`program`.

**Fix:** remove the ignored keys from the advertised schema (or document them as ignored) and add the `withRequiredArgs` alternative group for the certification identifier so an empty native call fails as `VALIDATION_ERROR`.

**Regression scenarios:**
- Positive: `apply_certification` with `{}` returns `VALIDATION_ERROR` naming the certification argument.
- Negative: passing `answers` no longer changes validation or outcome.

---

## CA-13 — Low — `compile_audit_packet` audits by default and skips the violation/fine path

**Where:** `src/farmbench/tools/registry/labor.ts#compile_audit_packet` (around line 1930 in the file; order 49.8) and `src/farmbench/engine/labour-management.ts#applyCertificationInspection`.

**What happens (source-verified):** `enforceInspection` defaults to `true`, so a diagnostic "compile packet" call can trigger a seeded draw and suspend a claim. When the draw fires, `applyCertificationInspection` suspends but does not call `recordViolation` or `settleCertificationFraudFines`, unlike Night and sale paths (no fine, no compliance violation record), so consequences differ by entry point.

**Fix:** either default `enforceInspection` to `false` (require explicit opt-in) or document that it is an inspection trigger; and route a fired draw through the same violation + fine authority.

**Regression scenarios:**
- Positive: `enforceInspection: true` with a fired draw posts the same fine/violation as a sale-path hit.
- Negative: with `enforceInspection: false` the packet is read-only and does not touch the draw markers.

---

## CA-14 — Low — Transitional-definition handling differs between read/write/sale paths

**Where:** `src/farmbench/tools/registry/certification.ts#definitionsFrom` (adds `organic_transitional`), `src/farmbench/tools/registry/compliance.ts` `reinstate_certification` (adds it), but `src/farmbench/tools/registry/markets-tool-sell-spot.ts`, `markets.ts`, `markets-specialty.ts`, `market-channels.ts`, `logistics.ts`, `registry-livestock-sales.ts` pass the raw catalog, `labour.ts` `compile_audit_packet` passes the raw catalog, and `observe-views.ts#certificationRows` uses the raw catalog.

**What happens (source-verified):** the current catalog contains `organic_transitional`, so no live divergence today. If a catalog omits it, `apply_certification` accepts it and `get_certifications` lists it, but the sale and packet paths cannot resolve its definition (no premium, no audit).

**Fix:** use one `certificationsWithTransitional` call in every consumer or drop the hardcoded transitional fallback and require the program in the catalog.

**Regression scenarios:**
- Positive: with the shipped catalog, all paths resolve all six programs identically.
- Negative: a catalog without `organic_transitional` cannot enrol a program the sale path cannot resolve.

---

## Implementation status (2026-12-31)

All fourteen findings are fixed in `src/` and verified with targeted tests. No finding remains blocked or partially implemented.

| ID | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| CA-01 | Critical | Implemented and verified | `src/farmbench/engine/certifications.ts`: `certificationAuditResolved`, `auditCertificationsNight` (skips any pre-resolved application-year and de-duplicates appended markers with a set). | `tests/unit/entity-readiness/contractors-certification-auditor.test.ts` — "CA-01 / CA-06 — one audit outcome per application-year" (sale-resolved skip then Night leaves no duplicate markers). |
| CA-02 | High | Implemented and verified | `certifications.ts#reinstateCertification` preserves `records` and derives `lastAuditPassed` from records completeness. | `tests/unit/entity-readiness/certifications-grass-fed.test.ts` — "records survive and lastAuditPassed reflects completeness"; "a missing record leaves lastAuditPassed false after reinstatement". |
| CA-03 | High | Implemented and verified | `certifications.ts`: `certificationRecordKey`, `certificationEvidenceDuplicate`, `recordCertificationPractice` rejects duplicates, `certificationRecordsComplete` counts distinct dated evidence keys; `registry/certification.ts#log_certification_record` returns non-destructive `DUPLICATE_RECORD`. | `tests/unit/entity-readiness/contractors-certification-auditor.test.ts` CA-03 suite; `tests/unit/entity-readiness/certifications-grass-fed.test.ts` CER-10 / CER-26. |
| CA-04 | Medium | Implemented and verified | `certifications.ts#certificationExpectedRecords` shares `certificationLastRequiredRecordYear` with `certificationRecordsComplete`. | `tests/unit/engine/markets-certification-contracts.test.ts:170` (`organic` at year 3 = 4 records); `tests/unit/sales-readiness-certification-premium.test.ts` F4. |
| CA-05 | Medium | Implemented and verified | `certifications.ts#resolveCertificationSale`: `!livestockOnly` guard on the value cap; `prorationBasis` states "not acreage-prorated". | `tests/unit/entity-readiness/welfare-certified-implementation.test.ts:147`; `tests/unit/entity-readiness/certifications-grass-fed.test.ts:164`. |
| CA-06 | Medium | Implemented and verified | Shared `certificationAuditResolved` predicate used by Night, sale and packet paths so one resolved outcome per application-year is final; `reinstate_certification` description documents that reinstatement does not clear the year's outcome. | `contractors-certification-auditor.test.ts` — "a reinstated claim is not re-suspended for the same year". |
| CA-07 | Medium | Implemented and verified | `registry/certification.ts#apply_certification` defaults to `certificationEligibleAcres` and bounds explicit acres; `availablePrograms` in `get_certifications` and `observe-views.ts` now expose `eligibleAcres`, `practiceReady`, `practiceReason`; `observe.ts` interface updated. | `contractors-certification-auditor.test.ts` — "availablePrograms previews practice readiness". |
| CA-08 | Medium | Implemented and verified | `auditCertificationsNight` emits `CERTIFICATION_SUSPENDED` notices via `withCertificationSuspendedNotices`; skipped draws no longer set `lastAuditPassed: false`; `get_certifications` `auditOutcome` reads the skip marker first. | `contractors-certification-auditor.test.ts` — "a skipped draw leaves lastAuditPassed unset"; updated `tests/unit/admin-fixes-certification.test.ts` C-08 stale expectation. |
| CA-09 | Low | Implemented and verified | `observe-alerts.ts#namedDeadlines` gates the reinstatement deadline on an in-force suspension and uses `suspendedUntilYearIndex`/`suspendedUntilDay`. | `tests/unit/entity-readiness/certifications-grass-fed.test.ts` CER-19; entity test CA-06 deadline cases. |
| CA-10 | Low | Implemented and verified | `reinstateCertification` derives `lastAuditPassed` from `certificationRecordsComplete` rather than forcing `true`. | `certifications-grass-fed.test.ts` — "a missing record leaves lastAuditPassed false after reinstatement". |
| CA-11 | Low | Implemented and verified | `state/invariants-extra.ts#assertCertifications` validates `suspendedUntilDay` (1..365), `suspendedUntilYearIndex` (>=0), paired suspension fields, `lastAuditYearIndex` and `lastAuditPassed`, plus duplicate dated evidence keys. | `contractors-certification-auditor.test.ts` — "assertCertifications rejects an out-of-range suspension day". |
| CA-12 | Low | Implemented and verified | `apply_certification` schema no longer advertises `answers`/`notes`; `tools/registry.ts#REQUIRED_TOOL_ARGS` adds the certification identifier alternative (`certification`, `certificationId`, `certification_id`, `program`). | `contractors-certification-auditor.test.ts` — "apply_certification with no program fails boundary validation". |
| CA-13 | Low | Implemented and verified | `applyCertificationInspection` routes fired draws through the same `recordViolation` + `settleCertificationFraudFines` + `withCertificationSuspendedNotices` authority as Night/sale; `compile_audit_packet` documents the `enforceInspection` draw and returns read-only data when false. | `contractors-certification-auditor.test.ts` CA-09 compile_audit_packet suite; source-verified. |
| CA-14 | Low | Implemented and verified | Every consumer resolves definitions through `certificationDefinitionsFor` / `certificationsWithTransitional` (`markets.ts`, `markets-specialty.ts`, `markets-tool-sell-spot.ts`, `market-channels.ts`, `logistics.ts`, `registry-livestock-sales.ts`, `labor.ts`, `observe-views.ts`, `compliance.ts`, `lending-night.ts`). | `tests/unit/entity-readiness/certifications-grass-fed.test.ts` CER-11; `tests/unit/sales-readiness-certification-premium.test.ts` F5. |

**Intentional behavior changes**
- A skipped audit draw leaves `lastAuditPassed` unset rather than `false`; `get_certifications.auditOutcome` reports `'skipped'` from the persisted skip marker.
- Once an application-year's audit outcome is recorded, reinstating a claim does not trigger a second draw or re-suspension in the same crop year; the next draw waits for the next crop year.
- `apply_certification` now fails schema validation as `VALIDATION_ERROR` when no program identifier is supplied.

**Golden/reference artifact impact:** adding the `certificationAuditResolved` export and the extra `availablePrograms` fields changes provider-visible observation/schema surface. `api-manifest.json` and any golden observation hashes covering `credentials.availablePrograms` are stale and were not regenerated (per instructions); they are not comparable to the pre-change snapshot until regenerated by the maintainer.
