# Findings and fixes - `organic`

Ranking rule (from the prompt): **Critical** = core-loop blocker, state corruption, harness crash or money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

Every finding below is `source-verified` unless stated otherwise; no runtime probe was run, so none is `runtime-probed`. Severity is judged for the certification domain with the `organic` entity in mind; findings marked **(multi-year)** only manifest after the 365-day horizon, in the multi-year continuation where `organic` can actually certify.

Preserved ids from the prior pack: CER-02, CER-03, CER-07, CER-10, CER-11. New ids start at CER-24. Prior CER-01, CER-04, CER-05 and CER-06 are re-verified as resolved and are not re-reported.

---

## CER-02 - Premium proration is per sale, optional and undisclosed (High, open)

- **Stage:** 4. **Evidence:** source-verified. **Prior id preserved; re-ranked from Medium** after tracing the split-sale and no-units call sites.
- **Evidence:** `src/farmbench/engine/certifications.ts#certificationPremiumPct` lines 327-331 compute `premium_pct * min(1, application.acres / saleUnits)`. `saleUnits` is a per-call argument: `sell_spot` passes the lot quantity, `markets.ts:1855` (processor) and `registry-livestock-sales.ts:921` pass none, and `markets-specialty.ts:1767-1769` passes it only when the result data happens to carry `quantity`. There is no annual premium ledger or cap, so each sale resets `min(1, ...)`. Only `markets.ts:895` publishes `certificationProrationBasis`; no path publishes the applied premium cents or `enrolledAcres`. Combined with CER-33, a tiny-acre claim with a zero fee can get the full rate at a no-units outlet.
- **Fix:** `src/farmbench/engine/certifications.ts#certificationPremiumPct` and `#resolveCertificationSale` - (1) derive `saleUnits` from the settled lot inside the resolver rather than trusting each caller, (2) add an annual per-application premium cap keyed in `programsState` (e.g. `cert_premium:<applicationId>:<yearIndex>`) so chunked sales cannot reset the basis, and (3) return `appliedPremiumCents`, `enrolledAcres` and `prorationBasis` in every sale result. If proration is kept, compare acre-equivalents, not acres with bushels/pounds/head.
- **Regression:** *Positive* - on a 40-acre certified claim, ten 40-bu sales and one 400-bu sale of the same total volume pay the same total premium, and every result reports the applied cents and basis. *Negative* - with no certification, or with incomplete records, every sale pays zero and reports the withheld reason.

## CER-10 - `compile_audit_packet` returns the run seed (High, open)

- **Stage:** 5. **Evidence:** source-verified.
- **Evidence:** `src/farmbench/tools/registry/labor.ts` line 1929 returns `seed: inspectionSeed` in the tool data, where `inspectionSeed` is `context.seed` (the run seed). The seed addresses every `uniform(...)` draw in the run, including weather, markets and audits. The tool is public and callable from day 1 in `M/A/E`.
- **Fix:** `src/farmbench/tools/registry/labor.ts` `compile_audit_packet` - delete `seed: inspectionSeed` from the returned data (and from any other packet output); keep the draw outcome ids only.
- **Regression:** *Positive* - a fixed-seed `compile_audit_packet {enforceInspection:true}` result contains no run-seed string while still returning fired/missed/passed/suspended ids. *Negative* - removing the field does not change the seeded outcome for the same application and day.

## CER-11 - Reinstatement destroys dated records and fakes a passed audit (High, open)

- **Stage:** 3, 5, 7. **Evidence:** source-verified.
- **Evidence:** `src/farmbench/engine/certifications.ts#reinstateCertification` lines 988-1013 rebuild `restored` from selected fields; `records` is omitted while `recordCount` is kept, and `lastAuditPassed` is set to `true` even though no audit passed. `registry/compliance.ts:1046-1047` promises "certified status and premium are restored immediately, and records still have to be filed before later audits" - the evidence is silently gone, so the next audit can re-suspend a claim the agent had documented.
- **Fix:** `#reinstateCertification` - spread the application (`{...application}`), explicitly clear `suspendedUntilDay`/`suspendedUntilYearIndex`, keep `records`, and set `lastAuditPassed` from the actual completeness of the records (`certificationRecordsComplete`) rather than hard-coding `true`.
- **Regression:** *Positive* - file two corroborated records, get suspended, call `reinstate_certification`, and the application still carries the two records and passes the next audit. *Negative* - an application whose `recordCount` is 2 but whose `records` are absent is not reported complete.

---

## CER-07 - Certified applications never expire or renew; a phantom annual expiry deadline is published (Medium, open)

- **Stage:** 6, 8. **Evidence:** source-verified.
- **Evidence:** `CertificationApplicationState.expiresAt` (`src/farmbench/engine/state/compliance-state.ts:25`) has no writer in the certification code; there is no renewal action in `certificationToolEntries`. Yet `src/farmbench/tools/registry/finance.ts:307-319` adds a `certification_expiry:<id>` deadline at `certifiedAt + 365` every year, pointing at `get_certifications`, even though `certificationStatus` never expires a certification on that basis.
- **Fix:** either write `expiresAt` when the transition completes (from a catalog term) and add a `renew_certification` action to `registry/certification.ts#certificationToolEntries`, or remove the `certifiedAt + 365` deadline from `registry/finance.ts` and gate any expiry alert on the real `expiresAt`.
- **Regression:** *Positive* - after the term, status is `expired`, the premium is zero, and renewal restores it. *Negative* - a fresh application is not expired and no expiry deadline is shown before `certifiedAt`.

## CER-24 - Duplicate dated evidence satisfies the annual record requirement (Medium, open)

- **Stage:** 3, 7. **Evidence:** source-verified.
- **Evidence:** `#recordCertificationPractice` (891-926) appends every accepted record without a uniqueness check, and `#certificationRecordsComplete` (594-625) counts rows per year (`records.filter(r => r.yearIndex === year).length >= annual`). The same corroborated work order re-filed twice satisfies `annual_record_requirement: 2` for `organic_transitional`, and N times for any N.
- **Fix:** `#recordCertificationPractice` - reject or ignore a record whose `(fieldId ?? herdId, yearIndex, day, kind)` already exists; additionally dedupe by that key in `#certificationRecordsComplete` so persisted duplicates from older saves cannot count twice.
- **Regression:** *Positive* - two distinct completed operations on different days satisfy a two-record requirement. *Negative* - the same operation filed twice satisfies only one record.

## CER-25 - Inspection-packet `ready` can never be true while any application is applying (Medium, open)

- **Stage:** 5. **Evidence:** source-verified.
- **Evidence:** `src/farmbench/engine/labour-management.ts#compileInspectionPacket` lines 421-433 set `ready = entries.length > 0 && entries.every(e => e.recordsComplete)`. `#certificationRecordsComplete` returns false unless the application is `certified` (line 599), so an in-transition `organic` claim forces `ready: false` for the rest of the run even though `#applyCertificationInspection` only audits certified applications.
- **Fix:** `#compileInspectionPacket` - compute readiness over the applications the audit will examine (`status === 'certified'`), and report applying applications as informational rows.
- **Regression:** *Positive* - with `organic` applying and one certified claim whose records are complete, the packet is ready. *Negative* - a certified claim with a missing record keeps it not ready.

## CER-26 - Packet audit suspends without a violation or fine, unlike the Night/sale audit (Medium, open)

- **Stage:** 5, 7. **Evidence:** source-verified.
- **Evidence:** `#applyCertificationInspection` (442-501) calls `suspendCertification` on a fired draw but never `recordViolation` and never posts the 50,000c fraud fine, while `#auditCertificationsNight` and `#resolveCertificationSale` do both for the same seeded draw. The packet is an agent-invoked audit surface, so the same offence has two prices.
- **Fix:** `#applyCertificationInspection` - route caught applications through the same consequence helper as the Night audit (record a `certification_fraud` violation and call `#settleCertificationFraudFines`), or delegate to `auditCertificationsNight`.
- **Regression:** *Positive* - a fired packet draw leaves one violation and a 50,000c fine (cash/payable), matching Night. *Negative* - a clean packet posts no ledger entry and no violation.

## CER-27 - Elevator settlement reconciliation discards a fired certification audit (Medium, open)

- **Stage:** 4, 7. **Evidence:** source-verified.
- **Evidence:** `src/farmbench/tools/registry/logistics.ts` lines 2007-2026 compare `cashPosted` (which includes any certification fraud fine posted by `resolveCertificationSale`) against the settlement ticket net (which does not include the fine). A fired audit therefore yields `SETTLEMENT_RECONCILIATION_FAILED` and returns the original `state`, discarding the suspension, the violation and the withheld-premium notice.
- **Fix:** `settle_elevator` - reconcile against the sale's own cash delta before the audit fine (or exclude `fines` from the delta), and on a reconciliation failure return the certification outcome state (or refuse before running the audit) instead of silently dropping the audit.
- **Regression:** *Positive* - a fired audit during elevator settlement still leaves the application suspended and the violation recorded, and the ticket reconciles. *Negative* - without an audit the ticket reconciles exactly as today.

## CER-28 - Organic observation gaps (Medium, open)

- **Stage:** 6. **Evidence:** source-verified.
- **Evidence:** `src/farmbench/engine/observe-views.ts` builds welfare (1102-1157) and grass-fed (1167-1245) cards but no organic card; `certificationActivationNote` is only called for those two. `src/farmbench/engine/observe-alerts.ts:1044-1060` pushes `transition_completion` only when `certificationId === 'organic_transitional'`. `src/farmbench/tools/registry/certification.ts` lines 433-497 omit the suspension deadline, the reinstatement fee and any non-self `enablingTool` for an applying claim. The sales credential row (1622-1658) reports `annual_record_requirement` as `expectedRecords` instead of `certificationExpectedRecords`.
- **Fix:** add an organic certification card (or generalize the existing card) publishing status, days remaining, transition completion date, eligible crops, records/expected, audit probability, suspension deadline, reinstatement fee and the carryover note; push `transition_completion` for every application with `certifiedAt`; add the suspension fields and a real next tool to `get_certifications`; have the sales row call `certificationExpectedRecords`.
- **Regression:** *Positive* - an enrolled organic application shows its transition deadline and carryover note in observation. *Negative* - with no application the card is absent and the program listing still shows the terms.

## CER-29 - The `records_filing` chore increments a counter no gate reads (Medium, open)

- **Stage:** 3, 5. **Evidence:** source-verified.
- **Evidence:** `src/farmbench/tools/registry/labor.ts` lines 1441-1461 call `recordCertificationPractice(next.extendedSystems?.certifications, filingTarget)` with no evidence for `assign_task {kind:'records_filing'}`. That increments `recordCount` but writes no `records[]`, so `certificationRecordsComplete` is unchanged. `recordCount` is only displayed (get_certifications, sales view, packet, reinstate result); no audit or sale reads it.
- **Fix:** route the chore through the same evidence rules as `log_certification_record` (require a field/herd, kind, day, corroborated work) or make it append a corroborated record tied to the task's completed work; otherwise remove the filing claim from the chore.
- **Regression:** *Positive* - a completed `records_filing` chore can move `recordsComplete` when it files a corroborated record. *Negative* - without evidence it is rejected and `recordCount` does not move.

## CER-30 - `certificationExpectedRecords` disagrees with `certificationRecordsComplete` (Medium, multi-year, open)

- **Stage:** 3, 6. **Evidence:** source-verified.
- **Evidence:** `#certificationExpectedRecords` (337-352) returns `max(1, certifiedYears + 1) * annual` and subtracts the transition years, while `#certificationRecordsComplete` (594-625) requires `annual` records for every year from `startedAt.yearIndex` to `clock.yearIndex`, including transition years. At `organic` certification (year 3), expected = 1 but completeness requires 4.
- **Fix:** `#certificationExpectedRecords` - compute from the same year loop as completeness (`(clock.yearIndex - startedAt.yearIndex + 1) * annual`, clamped), or extract one shared helper used by both.
- **Regression:** *Positive* - at organic certification, expected equals required (4). *Negative* - an applying claim reports 0 expected records.

## CER-31 - `certificationNavCents` swings by twice the fee on suspension and clock lapse (Medium, multi-year, open)

- **Stage:** 8. **Evidence:** source-verified.
- **Evidence:** `src/farmbench/engine/scoring.ts` lines 861-870 add `+feeCents` for `certified` and `-feeCents` for `suspended`; lines 943-946 feed it into NAV (forced haircut is 0 at 1074-1075). A suspension moves NAV by `-2*fee`, and because `#certificationStatus` lapses a suspension purely by clock, it moves back `+2*fee` with no payment or asset.
- **Fix:** keep the bucket at 0 (the fee is already expensed and the forced haircut is 0), or amortize it by remaining term and require an explicit reinstatement posting for any restoration; do not restore value on a clock lapse.
- **Regression:** *Positive* - suspending and then letting the clock lapse does not change NAV by `2*fee`. *Negative* - a paid reinstatement has a NAV effect no larger than its cash cost.

## CER-32 - `premiumCarryoverOnly` has no carryover path in the default season (Medium, open)

- **Stage:** 2, 8. **Evidence:** source-verified.
- **Evidence:** `src/farmbench/season/attempt.ts#executeAttemptInner` lines 476-491 always `createRun` from the opening scenario; no attempt consumes a prior attempt's terminal state. `SEASON_HORIZON_DAYS` is 365 (`season/manager.ts`). The catalog description and `#certificationActivationNote` say "carryover only", but only a single run longer than 1,095 days can complete the transition.
- **Fix:** either add a documented carryover of the certification seam into a later attempt/season, or stop advertising carryover: state "multi-year run only" in `certifications.json`, `#certificationActivationNote` and `get_certifications`' `premiumCarryoverOnly` label.
- **Regression:** *Positive* (if carryover is added) - a second 365-day attempt starting from a carried application certifies in year 3. *Negative* - a fresh attempt starts with no certification state. If no carryover is intended: *Positive* - the description says multi-year run only; *Negative* - no surface claims carryover.

## CER-33 - Enrolled acres are not bounded by eligible crop acres (Medium, open)

- **Stage:** 2, 4. **Evidence:** source-verified.
- **Evidence:** `apply_certification` (137-152) checks only `acres <= total field acres` (40 at opening), and `#certificationPracticeReady` requires only that *some* covered crop acreage exists. A claim can enrol 40 acres against 4 eligible acres; the premium proration then uses the enrolled 40.
- **Fix:** bound requested acres by the definition's eligible acres (covered base acres + covered stand/history acres) and return `eligibleAcres` in the `VALIDATION_ERROR` data; or store the acre basis from state rather than the caller.
- **Regression:** *Positive* - a 40-acre request with 40 eligible acres passes. *Negative* - a 40-acre request with 4 eligible acres is refused and names 4.

## CER-34 - Forward/HTA/basis/min-price delivery never applies the certification premium (Medium, open)

- **Stage:** 4. **Evidence:** source-verified.
- **Evidence:** `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` (832-1490, reached from `market-system.ts:548`) consumes lots and pays the contract price, but never imports or calls `resolveCertificationSale`; the seven other sale handlers do. A certified lot therefore pays the premium at spot/elevator but not through a forward contract.
- **Fix:** in `#settleDueForwardContracts`, resolve the certification premium for the contract crop through the same authority before posting revenue, and publish the premium line; keep the once-only contract settlement key.
- **Regression:** *Positive* - a certified claim with complete records pays the premium on a forward delivery. *Negative* - no certification, an uncovered crop, or incomplete records pays none.

## CER-35 - The compliance requirement row uses stored status and a dead-end enabling tool (Medium, open)

- **Stage:** 6, 7. **Evidence:** source-verified.
- **Evidence:** `src/farmbench/engine/compliance.ts#complianceRequirements` lines 972-990 publish `status: application.status` (the stored label) and `enablingTool: 'apply_certification'` for any non-suspended, non-certified application. For an applying organic claim, following the hint returns `ALREADY_ENROLLED`; a lapsed suspension still reads `suspended` because the stored label is not refreshed.
- **Fix:** derive the row from `#certificationStatus` (pass the definition/clock) or refresh the stored status, and choose the tool from the derived state: `applying` -> `log_certification_record`/`get_certifications`, `certified` -> `log_certification_record`, `suspended` -> `reinstate_certification`, `expired` -> `apply_certification`.
- **Regression:** *Positive* - an applying claim points at records/status, not apply. *Negative* - an expired claim still points at apply.

---

## CER-03 - Module header comment drift (Low, open)

- **Stage:** 1. **Evidence:** source-verified.
- **Evidence:** the header of `src/farmbench/engine/certifications.ts` lines 1-5 only says "Nothing here blocks a sale: a claim is attemptable, a seeded audit can catch missing records, so greenwashing is detectable and priced". It does not mention the multi-year transition clock, reachability, suspension/reinstatement, premium outlet rules or NAV.
- **Fix:** rewrite the module header to name each exported authority (status/transition, records, premium/sale resolution, seeded audit, suspension, reinstatement).
- **Regression:** *Positive* - the header names every exported authority and matches `api-manifest` exports. *Negative* - the header makes no claim contradicted by code (for example, it must not call audits advisory).

## CER-36 - Shadow `ORGANIC_TRANSITIONAL_DEFINITION` fallback can drift from the catalog (Low, open)

- **Stage:** 1. **Evidence:** source-verified.
- **Evidence:** `#ORGANIC_TRANSITIONAL_DEFINITION` (25-37) hard-codes the same id as the catalog row but with `crop_ids: ['*']` (catalog: 15 crops), and `#certificationsWithTransitional` appends it whenever the catalog lacks the id. Only the catalog row is active today.
- **Fix:** remove the engine fallback, or derive it from the catalog row and assert agreement in a catalog test.
- **Regression:** *Positive* - removing the catalog row makes the program absent (or identical), never a differently scoped program. *Negative* - the catalog row is unchanged today.

## CER-37 - `certificationStatusFromState` and `certificationStatus` can disagree (Low, open)

- **Stage**: 5, 6, 8. **Evidence:** source-verified.
- **Evidence:** `#certificationStatus` derives the boundary from `startedAt + transition_years*365`; `#certificationStatusFromState` uses the stored `certifiedAt` and returns `applying` when it is absent. Observation and scoring use the latter (`scoring.ts:864`, `observe-views.ts`), while sale/audit use the former. A legacy application without `certifiedAt` is `certified` for sales and `applying` for observation/NAV.
- **Fix:** make both read one persisted boundary (backfill `certifiedAt` on load, or have `#certificationStatus` prefer `certifiedAt` when present and validate it against the definition); add a regression that the two agree for every persisted application.
- **Regression:** *Positive* - a legacy application (no certifiedAt) reports the same status from both authorities. *Negative* - a tampered `certifiedAt` cannot certify before `startedAt + transition`.

## CER-38 - `get_certifications` discloses exact seeded audit days (Low, open)

- **Stage:** 6. **Evidence:** source-verified.
- **Evidence:** `#seededAuditSchedule` (42-74) loops all 365 days and returns the exact days on which `certificationAuditFires` is true, attached to every application row (480-485), while the description says audits "cannot be booked or scheduled".
- **Fix:** publish only aggregate risk (`auditProbabilityPct`, expected audits) or a coarse window; remove the exact day list.
- **Regression:** *Positive* - the result has no exact audit-day list but still reports the published probability. *Negative* - the internal draw is unchanged.

## CER-39 - `apply_certification` success payload omits the carryover disclosure (Low, open)

- **Stage:** 2, 6. **Evidence:** source-verified.
- **Evidence:** the `CONFIRM_REQUIRED` rejection (159-179) says "transition cannot complete inside this 365-day run; no premium will be paid", but the `OK` payload (231-251) reports `premiumPct: 18` and `daysRemaining` with no `unreachableThisRun`/activation note. The declared `notes` argument is neither read nor echoed (tolerated by the migration key set); `answers` is rejected as audited-unsupported.
- **Fix:** add `unreachableThisRun` and `activationNote` to the `OK` data, and drop `notes` from the schema or echo it in `ignoredArgs`.
- **Regression:** *Positive* - after `confirm:true`, the payload says the claim is carryover-only. *Negative* - a reachable program reports `unreachableThisRun: false`.

## CER-40 - `certificationUnreachableThisRun` ignores the run horizon (Low, open)

- **Stage:** 1, 2. **Evidence:** source-verified.
- **Evidence:** `#certificationUnreachableThisRun` (187-192) tests `transition_years * 365 > 365 - clock.day`; it ignores `yearIndex` and the configured `horizonDays` (the results schema admits up to 3,650). In a run of 1,096+ days an organic application started on day 1 can certify, but the tool still reports unreachable and demands confirmation.
- **Fix:** pass the remaining run days (from the dispatcher horizon) into the predicate, or at least account for `yearIndex`; keep the conservative answer only when no horizon is known.
- **Regression:** *Positive* - a 1,200-day run treats organic as reachable. *Negative* - a 365-day run still requires confirmation.

## CER-41 - Same-category duplicate enrolment is allowed (Low, open)

- **Stage:** 2, 7. **Evidence:** source-verified.
- **Evidence:** the `ALREADY_ENROLLED` check (122-136) matches only `application.certificationId === certificationId`, so `organic` and `organic_transitional` can both be enrolled; each charges a fee and carries record/audit duties while `certificationPremiumPct` pays only the best single rate.
- **Fix:** also reject an overlapping application when the category matches and crop/product coverage intersects (or document stacking and make the duty/audit accounting explicitly per application).
- **Regression:** *Positive* - `organic` then `organic_transitional` is refused as a duplicate. *Negative* - `organic` then `local_csa` (different category and outlet scope) remains allowed.

## CER-42 - `marketCrop` alias drops `winter_wheat` coverage at specialty/forage paths (Low, open)

- **Stage:** 4. **Evidence:** source-verified.
- **Evidence:** `organic.crop_ids` lists `winter_wheat`, but `src/farmbench/engine/markets.ts#marketCrop` maps `winter_wheat -> wheat`, and `markets-specialty.ts:924` and the forage path (`markets.ts:843`) pass the mapped value into `#certificationCoversCrop`, which compares against raw catalog ids. `sell_spot` passes the raw id, so the same lot pays at one outlet and not another.
- **Fix:** normalize both sides with `marketCrop` inside `#certificationCoversCrop` (or pass raw lot ids consistently from every sale path).
- **Regression:** *Positive* - a winter-wheat lot matches organic's `winter_wheat` entry at every outlet. *Negative* - `cut_flowers` still matches none.

## CER-43 - `assertCertifications` does not validate year indices or date triples (Low, open)

- **Stage:** 8. **Evidence:** source-verified.
- **Evidence:** `src/farmbench/engine/state/invariants-extra.ts#assertCertifications` (900-955) validates id/status/acres/fee/recordCount/started day/ticks and record shapes, but not `startedAt.yearIndex`, `certifiedAt`, `expiresAt`, `suspendedUntilYearIndex/Day`, or that `certifiedAt >= startedAt` and the suspension fields are paired.
- **Fix:** add those bounds and ordering rules (and a record `yearIndex` bound), mirroring the clock rules in the certification engine.
- **Regression:** *Positive* - a valid multi-year application with suspension fields passes. *Negative* - a negative `startedAt.yearIndex`, a lone `suspendedUntilDay`, or `certifiedAt` before `startedAt` throws at the Night close.
