# Findings and fixes - local CSA

Audit basis: seed `1`, ruleset `realism_v1`, `standard` canonical opening, 365 days / 1,460 ticks. All findings are **open** in current source; none is runtime-probed. Severities: Critical / High / Medium / Low per the prompt's rubric.

---

## CER-02 - Premium proration is per-call and dimensionally mixed (High, open)

- **Location:** `src/farmbench/engine/certifications.ts#certificationPremiumPct` (rate `definition.premium_pct * Math.min(1, application.acres / saleUnits)`), `#resolveCertificationSale` (`prorationBasis`), every sale caller that passes `saleUnits: quantity`.
- **Evidence:** `application.acres` is an acre count while `saleUnits` is bushels, pounds, kilograms, hundredweights or head. A 40-acre enrolment selling 7,200 bu of corn gets `12% * 40/7200 = 0.0667%`; the same 7,200 bu sold in 40-bu calls gets the full 12% on each call because the cap is recomputed per call and nothing in `CertificationApplicationState` records cumulative certified units or premium.
- **Consequence:** the advertised 12% is effectively unattainable in bulk (a single 7,200-bu corn sale pays about 2,294c against a 32,000c fee) and unbounded when sales are split (about 412,920c for the same volume). The fee is recovered in about 14 chunked sales (560 bu), less than one day of `food_hub` capacity.
- **Fix:** add `premiumPaidYearIndex?: number` and `premiumPaidCents?: number` (or `certifiedSaleUnits`) to `src/farmbench/engine/state/compliance-state.ts#CertificationApplicationState`; publish `CERT_PREMIUM_CENTS_PER_ACRE_YEAR`; in `certificationPremiumPct` compute the remaining annual cap and in `resolveCertificationSale` apply `min(premiumPct, remainingCap / max(1, saleRevenue))` and persist the paid amount once from the single sale writer. Validate the new fields in `src/farmbench/engine/state/invariants-extra.ts#assertCertifications`.
- **Positive regression:** two 40-bu `food_hub` sales of certified corn: the first pays 12%, the second pays only the remaining annual cap, and the sum never exceeds the cap.
- **Negative regression:** an uncertified farm, or a sale at a non-requiring outlet, pays 0 and consumes no cap.

---

## LCSA-01 - Reinstatement discards filed certification records (High, open)

- **Location:** `src/farmbench/engine/certifications.ts#reinstateCertification` (the `restored` object copies id, certificationId, status, startedAt, certifiedAt, expiresAt, acres, feeCents, recordCount, lastAuditYearIndex and sets `lastAuditPassed: true`, but never copies `records`).
- **Evidence:** `recordCount` is preserved while `records` is dropped, so a reinstated application can report `recordCount: 3` with `records: []`.
- **Consequence:** paying the full reinstatement fee destroys the evidence the audit is about, `certificationRecordsComplete` immediately returns false, and the next sale re-runs the seeded audit against an application that looks unfiled. It also breaks the documented promise that reinstatement "keeps its original start date and record count".
- **Fix:** in `reinstateCertification`, carry `...(application.records === undefined ? {} : { records: application.records })` into `restored` (and keep the suspension fields out as today).
- **Positive regression:** enrol, file a corroborated record, force a suspension, reinstate: the record list is unchanged and `get_certifications` reports the same `recordCount`/`records`.
- **Negative regression:** reinstatement never produces `recordCount > records.length` for an application that has a `records` array.

---

## LCSA-02 - Suspension is unannounced and the status surfaces name the wrong recovery tool (Medium, open)

- **Location:** `src/farmbench/engine/certifications.ts#suspendCertification` and `#auditCertificationsNight` (no notice writer); `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` and `src/farmbench/tools/registry/certification.ts#certificationToolEntries` (`enablingTool` is `recordsComplete ? 'get_certifications' : 'log_certification_record'`, ignoring suspension); `src/farmbench/engine/observe-alerts.ts#namedDeadlines`.
- **Evidence:** a suspension changes status, records a violation and posts a fine, but writes no notice or alert. While suspended, `certificationRecordsComplete` is always false (status gate), so the sales credential row points at `log_certification_record` (a call that can never restore completeness) and `get_certifications` falls back to `get_certifications`; neither names `reinstate_certification`. Only `get_nmp_status` and the deadline row mention it.
- **Consequence:** the agent can burn rounds filing records into a suspended application and never learn the paid reinstatement path from the status surfaces; only `get_nmp_status` and the deadline row mention it.
- **Fix:** emit a `CERTIFICATION_SUSPENDED` notice (application id, reason, `enablingTool: 'reinstate_certification'`, suspension end) from the audit writers; in both readouts select `reinstate_certification` when the derived status is `suspended`; carry `suspendedUntilYearIndex/Day` on the deadline.
- **Positive regression:** a forced suspension produces exactly one notice naming `reinstate_certification`, and both status readouts report it as the enabling tool.
- **Negative regression:** a clean audit, or a draw that misses, writes no suspension notice.

---

## LCSA-03 - The labour audit reports a missed draw as passed and suspends without the fraud record or fine (Medium, open)

- **Location:** `src/farmbench/engine/labour-management.ts#applyCertificationInspection`; `src/farmbench/tools/registry/labor.ts` `compile_audit_packet`.
- **Evidence:** on a missed draw the application is pushed to `passedApplicationIds` and `auditDrawMissedApplicationIds`; the tool notice says "inspection passed: filed farm keeps its premium". On a hit it calls `suspendCertification` only - no `recordViolation`, no fraud fine - unlike `auditCertificationsNight` and `resolveCertificationSale`.
- **Consequence:** three live audit surfaces give three different consequences for the same seeded draw, and a miss is labelled a pass even when records are incomplete.
- **Fix:** extract one shared audit helper (draw, suspend, record violation, settle fine, stamp `lastAudit*`) and call it from all three; on a miss report `drawMissedApplicationIds` without adding the application to `passed`.
- **Positive regression:** a forced hit through `compile_audit_packet` suspends, records a `certification_fraud` violation and posts the 50,000c fine exactly once.
- **Negative regression:** a forced miss suspends nothing, records nothing, and the notice says the draw was missed rather than passed.

---

## LCSA-04 - The certification NAV bucket capitalises the fee and double-charges a suspension (Medium, open)

- **Location:** `src/farmbench/engine/scoring.ts#collectRawSums` (`certificationNavCents`: `+feeCents` certified, `-feeCents` suspended), `#assembleNav` (positive capped by the `certification` haircut, negative passed through), `#FORCED_LIQUIDATION_HAIRCUTS` (`certification: 0`), `#NAV_BUCKET_BASES`, `#NAV_BUCKET_PRODUCERS`.
- **Evidence:** `apply_certification` debits the `marketing` expense for the fee, but the holding-basis NAV adds the same amount back as an asset at par; the forced basis values it at zero; a suspension subtracts the fee a second time in both bases. The bucket is not described in `lat.md/scoring.md`'s optional-bucket section.
- **Consequence:** the fee never reduces the headline (holding) score, a suspension costs the fee twice plus the fine, and the sign flip has no ledger counterpart. Enrolling in a certification is score-neutral and being suspended is a book-only penalty.
- **Fix:** pick one documented treatment. Either keep the bucket as an audit memo outside `total` (the pattern already used by `infrastructureAssetNavCents`), or keep a going-concern mark clamped at zero and never negative: `Math.max(0, ...)` with suspension writing zero rather than `-fee`. Document it in `lat.md/scoring.md`.
- **Positive regression:** enrolling posts only the cash/expense effect and NAV does not rise by the fee; a suspension changes NAV by the fine, not by a second fee.
- **Negative regression:** an application with no fee or an absent seam contributes exactly 0.

---

## LCSA-05 - Record completeness accepts duplicate and program-irrelevant records (Medium, open)

- **Location:** `src/farmbench/engine/certifications.ts#certificationRecordsComplete`, `#certificationRecordHasEvidence`, `#recordCertificationPractice`.
- **Evidence:** completeness counts shape-valid records per year with no deduplication and no relation to the definition's crops. Filing the same corroborated `(field, day, yearIndex, kind)` twice satisfies `annual_record_requirement: 2`; a record backed by work on a crop the program does not cover satisfies `local_csa`.
- **Consequence:** the annual record duty - the entity's compliance core - can be met with one day of work or with unrelated work, so the audit deters only the wholly unfiled.
- **Fix:** deduplicate by `${fieldId ?? herdId}:${yearIndex}:${day}:${kind}` (or refuse duplicates in `recordCertificationPractice` with a specific code) and require the field's crop (or the herd's product) to pass `certificationCoversCrop` before the record counts.
- **Positive regression:** two identical records count once, so the application stays incomplete until a second distinct corroborated record exists.
- **Negative regression:** two distinct corroborated records on covered crops still count twice.

---

## LCSA-06 - Enrolled acres, the proration denominator, are never disclosed (Medium, open)

- **Location:** `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (credential rows), `src/farmbench/tools/registry/certification.ts#certificationToolEntries` (`get_certifications` data), `src/farmbench/tools/registry/market-channels.ts` (publishes only `certificationPremiumPct`, not `resolveCertificationSale`'s `enrolledAcres`/`prorationBasis`).
- **Evidence:** no readout publishes `application.acres`; the sale result drops `prorationBasis` even though `resolveCertificationSale` returns it.
- **Consequence:** an agent sees a 12% program and a 0.07% premium with no way to understand the dilution or to decide how many acres to enrol.
- **Fix:** publish `acres`, `enrolledAcres` and `prorationBasis` in `get_certifications` and in every sale result that applies a premium; add `acres` to the credential row.
- **Positive regression:** a 40-acre/2,500-bu sale returns `enrolledAcres: 40`, `saleUnits: 2500` and a basis string showing the ratio.
- **Negative regression:** a sale with no active certification returns no proration fields rather than zeros.

---

## LCSA-07 - Expected-record count disagrees with the enforced completeness rule at the year boundary (Medium, open)

- **Location:** `src/farmbench/engine/certifications.ts#certificationExpectedRecords` versus `#certificationRecordsComplete`.
- **Evidence:** expected uses `floor((now - startedAt)/365) - transition + 1` years, while completeness requires a record in **every** `yearIndex` from enrolment through the current year. Enrol on day 200 of year 0: on year 1 day 1 the expected count is 1 but 2 records are required.
- **Consequence:** the published target (`get_certifications.expectedRecords`, `salesView.expectedRecords`, welfare/grass-fed cards) tells the agent it is complete when the audit will treat it as incomplete.
- **Fix:** derive both from one helper, e.g. `years = clock.yearIndex - application.startedAt.yearIndex + 1; expected = Math.max(1, years) * annual`.
- **Positive regression:** in the day-200/year-1 example both readouts report 2.
- **Negative regression:** enrolment and first readout in the same year report 1.

---

## LCSA-08 - The namesake CSA channel does not require the CSA certification (Medium, open)

- **Location:** `src/farmbench/catalog/data/markets/markets.json` (`direct_csa` vs `food_hub`), `src/farmbench/catalog/data/certifications/certifications.json` (`local_csa`).
- **Evidence:** `direct_csa` ("Direct / CSA share") has a 22% headline premium, 600 units/day and no `requires_certification`; `food_hub` has an 8% headline premium and requires `local_csa`.
- **Consequence:** an agent can run the CSA channel without the CSA certification, while the certified outlet pays a lower headline premium; the certification's identity and incentive are inverted.
- **Fix:** product decision - either set `requires_certification: local_csa` on `direct_csa` (and rebalance its premium), or rename the certification/outlet so the identity is coherent, and document the intended channel in `lat.md/marketing-channels.md`.
- **Positive regression:** the channel named CSA refuses a sale without `local_csa` and pays it with the certification.
- **Negative regression:** unrelated direct channels remain uncertified and unchanged.

---

## CER-12 - The outlet contract still accepts a boolean and is enforced on only one sale path (Low, open)

- **Location:** `src/farmbench/engine/certifications.ts#certificationOutletMatches`; committed test `tests/unit/admin-fixes-certification.test.ts` (`certificationOutletMatches(csa, true)` expected true); `#resolveCertificationSale` outlet options; `src/farmbench/tools/registry/market-channels.ts` (the only caller passing `outletCertification`).
- **Evidence:** boolean `true` matches any program; the unit test and an entity-readiness test pin that. No live caller passes the boolean today, but `sell_spot`, `settle_elevator`, specialty, forage and livestock paths never pass an outlet at all, so a future `requires_certification` outlet on those paths would be neither gated nor paid.
- **Consequence:** latent wrong-program premium and a split enforcement contract.
- **Fix:** narrow the parameter to the catalog id string (drop the boolean branch or reject it explicitly), pass `channel.requires_certification` from every handler that can sell a requiring channel, and update the tests to the id.
- **Positive regression:** `food_hub` pays `local_csa`; an outlet requiring another id pays only that program.
- **Negative regression:** boolean `true` and `undefined` pay nothing.

---

## LCSA-09 - Audit disclosure and the once-a-year marker allow audit avoidance (Low, open)

- **Location:** `src/farmbench/tools/registry/certification.ts#seededAuditSchedule`; `src/farmbench/engine/certifications.ts#certificationNightAuditKey` and the marker check in `#auditCertificationsNight`.
- **Evidence:** `get_certifications` lists the exact day numbers on which the seeded draw fires for the current year, and the Night audit writes `certification_audited:<id>:<year>` after the first draw whatever its result, so a miss ends Night auditing for the year.
- **Consequence:** an agent can read the fire days, sell only on other days and keep a records-incomplete certification unsuspended (the 12% still requires records, but the channel access survives).
- **Fix:** publish only the probability and next window rather than the exact day list (or derive it from a commitment), and make the Night audit retry on later nights while records remain incomplete rather than stamping a miss.
- **Positive regression:** a second Night with incomplete records still performs a draw after a first miss.
- **Negative regression:** an audit that fires suspends once and is not repeated for a suspended application.

---

## LCSA-10 - Deadline projections disagree with persisted dates (Low, open)

- **Location:** `src/farmbench/engine/observe-alerts.ts#namedDeadlines` (certification loop); `src/farmbench/tools/registry/finance.ts` (certification expiry loop).
- **Evidence:** the reinstatement deadline is pushed with the *current* `yearIndex`/`day` instead of `suspendedUntilYearIndex/Day` (the committed test even asserts due day = today). The finance readout advertises `certification_expiry` at `certifiedAt + 365`, but no engine path writes `application.expiresAt` or expires an application.
- **Consequence:** a reinstatement "due today" row repeats every day, and an expiry obligation is shown that settlement never enforces.
- **Fix:** use `suspendedUntilYearIndex/Day` for the reinstatement row, and either write/enforce `expiresAt` at certification or remove the finance expiry row and point at `get_certifications`.
- **Positive regression:** a suspension until year 1 day 100 shows due day 100.
- **Negative regression:** with no suspended application there is no reinstatement row; with no enforced expiry there is no expiry row.

---

## LCSA-11 - Provider-schema/dispatch parity warts (Low, open)

- **Location:** `src/farmbench/tools/registry/certification.ts` (`apply_certification` `inputSchema` includes `answers`; `log_certification_record` schema has no required alternatives); `src/farmbench/tools/input-schema-fallbacks.ts#AUDITED_TOOL_ARG_KEYS` (`answers` is `unsupported`).
- **Evidence:** `answers` is advertised but rejected at dispatch; `log_certification_record` needs field/herd plus kind at the handler while the schema marks nothing required.
- **Consequence:** a native caller is offered an argument that always fails, and the record tool's real contract is only in its description.
- **Fix:** remove `answers` from the schema (or honour and echo it), and declare the evidence alternatives (`anyOf` over `fieldId`/`herdId` plus `kind`) for `log_certification_record`.
- **Positive regression:** every advertised key is either honoured or echoed; an evidence-bearing call validates.
- **Negative regression:** a call with no evidence still returns the specific `VALIDATION_ERROR`.

---

## LCSA-12 - Fraud-fine settlement marks the oldest uninspected violation, and violation ids are length-based (Low, open)

- **Location:** `src/farmbench/engine/certifications.ts#settleCertificationFraudFines`; `src/farmbench/engine/compliance.ts#recordViolation`.
- **Evidence:** the fine total is for the newly caught applications, but the marker loop marks the first uninspected `certification_fraud` violations in array order, which can be an older one. `VIOL-<year>-<day>-<len+1>` derives identity from the array length.
- **Consequence:** wrong violation carries the fine; an id could be reused if the list were ever pruned (it is not today).
- **Fix:** return the new violation id from `recordViolation` (or read the last appended entry) and mark exactly those ids; derive ids from a persisted high-water sequence (`src/farmbench/core/ids.ts#nextSequenceAfter`).
- **Positive regression:** two catches in one day produce two violations each carrying its own fine.
- **Negative regression:** an older uninspected violation stays uninspected and unfined.

---

## LCSA-13 - Certification bookkeeping is not reconciled by the invariant (Low, open)

- **Location:** `src/farmbench/engine/state/compliance-state.ts#CertificationApplicationState` (`recordCount` documented as "for the current crop year"); `src/farmbench/engine/state/invariants-extra.ts#assertCertifications`; `src/farmbench/tools/registry/certification.ts` acres check.
- **Evidence:** `recordCount` is cumulative; the invariant validates neither `certifiedAt`/`suspendedUntil*` nor `recordCount` against `records.length`; `apply_certification` caps acres at total farm acres rather than covered-crop acres.
- **Consequence:** a corrupt or inflated application can pass the invariant, and a 40-acre enrolment can back a premium on almost no eligible production.
- **Fix:** document the cumulative semantics, validate the optional date stamps and `recordCount === (records?.length ?? 0)` in `assertCertifications`, and derive/limit the enrolled acres from covered-crop acreage in `apply_certification`.
- **Positive regression:** a tampered application with `recordCount: 5` and one record fails the invariant.
- **Negative regression:** a valid enrolled application still passes.

---

## LCSA-14 - No local CSA observation card and no certification rows in `get_programs` (Low, open)

- **Location:** `src/farmbench/engine/observe-views.ts` (`welfareCertificationView`, `grassFedCertificationView` only); `src/farmbench/tools/registry/programs.ts#programsToolEntries`.
- **Evidence:** only welfare and grass-fed have dedicated cards; `get_programs` carries no certification data.
- **Consequence:** the `local_csa` outlet requirement and record state are only discoverable through the generic credentials slice and `get_certifications`.
- **Fix:** add a generic certification card (status, records, acres, outlet requirement, next tool) or extend the credentials slice, and either include certifications in `get_programs` or document the split.
- **Positive regression:** an enrolled `local_csa` appears in observation with its outlet requirement and next tool.
- **Negative regression:** with no applications there is no card.

---

## LCSA-15 - A fraud catch on one program zeroes every program's premium for that sale (Low, open)

- **Location:** `src/farmbench/engine/certifications.ts#resolveCertificationSale` (`const paidPct = fraudCaught ? 0 : premiumPct;`).
- **Evidence:** `premiumPct` is the best rate across active applications with complete records; a catch on any one of them (e.g. `local_csa`) sets the paid rate to 0 even when another (e.g. `organic_transitional`) is complete.
- **Consequence:** one program's compliance failure removes an unrelated program's earned premium for that sale.
- **Fix:** price the premium per application (or filter out caught applications and take the max of the rest) instead of zeroing the aggregate.
- **Positive regression:** `organic_transitional` complete and `local_csa` caught: the organic 9% is still paid and only `local_csa` is suspended.
- **Negative regression:** when every active program is caught the paid premium is 0.
