# Findings and fixes — `organic_transitional`

Audit date 2026-12-18. Evidence basis source-first; **no finding is runtime-probed**.
Severity follows the prompt: Critical = core-loop blocker, state corruption, harness crash or
money mint; High = advertised capability dead, materially misleading, economically
exploitable or major compliance gap; Medium = partial mechanic, hidden state or material
agent friction; Low = localized schema/document/helper drift.

## Carried ids (resolved, not re-reported)

CER-01, CER-04, CER-05, CER-06 and CER-09 were resolved by earlier remediation and are not
re-reported. I re-checked the current source for the two that touch this stage set:
`salesView` derives `recordsComplete`/the enabling tool from `certificationRecordsComplete`
(CER-01), and `log_certification_record` rejects evidence-free or uncorroborated filings
(CER-05). CER-18 below is a *different* writer (`assign_task`), not a re-report of CER-05.

CER-02, CER-03 and CER-07 are carried with their ids; their status is re-derived here from
current source.

---

## CER-10 (High) — Premium is capped per sale, not per application-year; chunked sales pay 9% on unlimited volume

**Evidence (source-verified).** `src/farmbench/engine/certifications.ts#certificationPremiumPct`
lines 327-331: `rate = premium_pct × min(1, application.acres / saleUnits)`. `saleUnits` is
the sale quantity in the lot's own unit (bu/lb/kg/bunches), compared directly with acres.
`#resolveCertificationSale` (1039-1223) recomputes the rate on every sale and persists no
year-to-date units or premium. `CertificationApplicationState`
(`src/farmbench/engine/state/compliance-state.ts` lines 18-36) has no premium budget field.
Callers pass `saleUnits: quantity` at
`src/farmbench/tools/registry/markets-tool-sell-spot.ts` (399),
`src/farmbench/tools/registry/market-channels.ts` (1185),
`src/farmbench/tools/registry/logistics.ts` (1874),
`src/farmbench/tools/registry/markets.ts` (862),
`src/farmbench/tools/livestock/registry-livestock-sales.ts` (927), and conditionally in
`src/farmbench/tools/registry/markets-specialty.ts` (1767-1769).

**Arithmetic (source-derived, seed-independent).** 40 acres, corn at 460¢/bu:
one sale of 1,000 bu pays 460 × 1,000 × 9% × (40/1,000) = 1,656¢; 25 sales of 40 bu pay
25 × 1,656 = 41,400¢; 20,000 bu sold 1 bu at a time pays 828,000¢. A 1-acre enrolment
(fee 1,500¢) still gives 9% on each 1-bu sale because `min(1, 1/1) = 1`.

**Fix.** Add a persisted per-application/year allowance to
`src/farmbench/engine/state/compliance-state.ts#CertificationApplicationState`
(e.g. `premiumYearIndex?: number`, `premiumUnitsUsed?: number`) and consume it in
`src/farmbench/engine/certifications.ts#resolveCertificationSale`: compute the remaining
allowance from an acre-equivalent production basis (or a premium-cents budget) before
applying the rate, decrement it by the sale units, reset on year change, and validate it in
`src/farmbench/engine/state/invariants-extra.ts#assertCertifications`. Publish the remaining
allowance in the sale result.

**Positive regression.** Enrol 40 acres with complete records, sell 40 bu of corn twice on
the same day; the first sale reports 9% and the second reports 0% (or a reduced rate), and
the total premium never exceeds `9% × price × acres` for the year.

**Negative regression.** Two distinct applications (or the same application in the next
year) each get their own allowance; a single 40-bu sale still pays the full 9%; a sale with
no active certification still pays 0 and does not consume another application's allowance.

---

## CER-11 (High) — `resolveCertificationSale` is not shared by every crop-sale outlet

**Evidence (source-verified).** `sellSpotLot`
(`src/farmbench/engine/markets.ts` line 932) is the common settlement call. Seven handlers
resolve certification first (listed in stage 4). These callers settle without it:
`src/farmbench/engine/market-system.ts#settleLimitOrdersNight` (fill at 1785),
`src/farmbench/engine/marketing-contracts.ts` forward/deferred-pay delivery (sale at 1281),
`src/farmbench/tools/registry/community.ts` co-op delivery (732) and neighbour sale (1102),
`src/farmbench/tools/registry/advanced-systems.ts` negotiated sale (780). None of them runs
the seeded audit either. (Crop-share delivery at `lease-engine.ts` 1333 settles the
landlord's share and may be intentionally excluded.)

**Fix.** Make certification resolution part of the shared settlement authority rather than
per-handler code: add a `resolveCertifiedSale` wrapper (or a `certification` parameter on
`sellSpotLot`) in `src/farmbench/engine/certifications.ts` and call it from every crop-sale
settlement listed above. For the Night-only paths
(`settleLimitOrdersNight`, forward delivery) thread `certificationDefinitions`, `seed` and
`recordViolation` through `FinanceNightContext`/the market system context, mirroring
`src/farmbench/engine/finance/lending-night.ts` (132-144). Keep the crop-share landlord
settlement out only if that exclusion is documented in its result.

**Positive regression.** A certified corn lot delivered on a forward contract and a
certified corn lot filled by a resting limit order each report the same certification
premium as `sell_spot` on the same day/seed, and an incomplete claim at either outlet is
audited with the same 35% draw.

**Negative regression.** An uncertified farm still settles both paths with zero premium and
no suspension; a rejected/wet delivery still leaves the certification state untouched.

---

## CER-12 (High) — Skipped-audit markers are treated as program elections and block unrelated programs

**Evidence (source-verified).** `src/farmbench/engine/certifications.ts#auditCertificationsNight`
writes `cert_audit_skipped:<applicationId>:<yearIndex>:<day>` into
`programsState.applications` (lines 832-843). `src/farmbench/tools/registry/programs.ts#NON_PROGRAM_PREFIXES`
(196-208) lists `certification_audited:` but **not** `cert_audit_skipped:`, so
`#stackableApplications` keeps the marker. `src/farmbench/engine/programs.ts#programStackingConflict`
(78-105) normalizes both sides to their first segment and returns true when the normalized ids
are equal (line 93). Two skipped markers with different days normalize to the same
`cert_audit_skipped` and conflict; `#programStackingAllowed` then returns false and
`apply_grant`/ARC election return `PROGRAM_CONFLICT`. Markers are never pruned.

**Fix.** Add `'cert_audit_skipped:'` to
`src/farmbench/tools/registry/programs.ts#NON_PROGRAM_PREFIXES` (ideally also move audit
bookkeeping out of `programsState.applications` into a certification-owned marker seam).

**Positive regression.** With two `cert_audit_skipped:` markers in state, `apply_grant` for
a normal program succeeds instead of returning `PROGRAM_CONFLICT`.

**Negative regression.** Two genuinely conflicting elections (e.g. an active `crp:` and a
new `arc_plc:` election) still return `PROGRAM_CONFLICT`; the markers remain visible only as
audit history.

---

## CER-13 (High) — Duplicate certification records satisfy the annual record duty

**Evidence (source-verified).** `src/farmbench/engine/certifications.ts#recordCertificationPractice`
(890-926) appends evidence without checking for an existing identical record.
`#certificationRecordsComplete` (594-625) counts records per year with
`records.filter(record => record.yearIndex === year).length >= annual` (2). The corroboration
check in `#certificationEvidenceCorroborated` is stateless, so the same completed work order
can be filed twice. `assertCertifications` only bounds the array at 2,000
(`src/farmbench/engine/state/invariants-extra.ts` 930-952).

**Fix.** In `#recordCertificationPractice` (or the `log_certification_record` handler),
reject a record whose `(fieldId ?? herdId, kind, yearIndex, day)` tuple already exists with a
specific `DUPLICATE_CERTIFICATION_RECORD` result, and derive `recordCount` from
`records.length` instead of a separate counter. Optionally cap records at the invariant bound
and return `LIMIT_REACHED` rather than letting the dispatcher report `INVARIANT_VIOLATION`.

**Positive regression.** Filing the same field/day/kind twice leaves `recordsComplete` false
for `annual_record_requirement: 2`; two distinct work events (different day or field) make it
true.

**Negative regression.** Two records from the same field but different days, or the same day
on different fields, are accepted; `get_certifications` reports `recordCount` equal to the
retained records.

---

## CER-02 (Medium) — Premium disclosure is inconsistent across sale results (carried, still open)

**Evidence (source-verified).** `sell_spot` reports `certificationPremiumPct` only when
> 0 (`src/farmbench/tools/registry/markets-tool-sell-spot.ts` 921-923) and never the premium
cents or proration basis; `sell_direct` always reports the pct but no basis
(`market-channels.ts` 1353-1364); `settle_elevator` reports pct and a ticket line
(`logistics.ts` 1885-1889, 2090-2105); `sell_forage` reports pct **and**
`certificationProrationBasis` (`markets.ts` 894-895); livestock reports pct only
(`registry-livestock-sales.ts` 1588-1600); specialty reports pct and a withheld reason
(`markets-specialty.ts` 1782-1785). An ineligible crop yields a silent zero with no reason.

**Fix.** In `src/farmbench/engine/certifications.ts#CertificationSaleOutcome` add
`appliedPremiumCents` and `appliedApplicationIds`, and return them (plus
`prorationBasis` and a `notCoveredReason`) from every sale handler that calls
`resolveCertificationSale`; include the block when the pct is 0.

**Positive regression.** A sale on a certified covered crop reports pct, cents and basis that
reconcile to `effectivePrice × quantity − basePrice × quantity`.

**Negative regression.** An uncovered crop reports pct 0 with `notCoveredReason` and no
premium cents; an uncertified farm reports the same zero block without a suspension notice.

---

## CER-14 (Medium) — `expectedRecords` disagrees with the `recordsComplete` gate at the year boundary

**Evidence (source-verified).** `src/farmbench/engine/certifications.ts#certificationExpectedRecords`
(336-352) counts elapsed 365-day periods from `startedAt`. `#certificationRecordsComplete`
(594-625) requires `annual` records for every calendar `yearIndex` from
`startedAt.yearIndex` to `clock.yearIndex`. Enrol on year 0 day 300: on year 1 day 1 the
readout says 2 expected while the gate requires 4 (2 for year 0 + 2 for year 1). The same
raw-annual value is used by `salesView` (`observe-views.ts` line 1630).

**Fix.** In `#certificationExpectedRecords`, mirror the gate:
`(clock.yearIndex - application.startedAt.yearIndex + 1) × annual` when certified (with the
transition adjustment if `startedAt.yearIndex` is before `certifiedAt.yearIndex`), or export a
shared `requiredRecordsForYear` helper used by both.

**Positive regression.** A mid-year enrolment shows `expectedRecords` 4 at the first day of
year 1, exactly when `recordsComplete` starts requiring 4.

**Negative regression.** Within the enrolment year both report 2; an unreached year is not
counted early.

---

## CER-15 (Medium) — `winter_wheat` is advertised eligible but normalized to `wheat` and never pays on several paths

**Evidence (source-verified).** The catalog lists `winter_wheat`
(`src/farmbench/catalog/data/certifications/certifications.json` 42-58).
`src/farmbench/engine/markets.ts#marketCrop` (770-774) maps `winter_wheat → wheat`.
`src/farmbench/engine/certifications.ts#certificationCoversCrop` (234-243) compares the raw
`cropId` with the raw `crop_ids`, so a caller passing `wheat` never matches `winter_wheat`.
`#certificationPracticeReady` (445-457) compares `coveredCrops.includes(marketCrop(stand.id))`,
so a winter-wheat stand/history never counts as commodity evidence (base acres still do
because they are keyed `winter_wheat`). `src/farmbench/tools/registry/markets-specialty.ts`
(924) and `markets.ts` forage (843-847) pass `marketCrop(...)`; `sell_spot`, `sell_direct`
and `settle_elevator` pass the raw id. So the same crop can be covered at one outlet and not
another.

**Fix.** Normalize both sides inside
`src/farmbench/engine/certifications.ts#certificationCoversCrop` (compare
`marketCrop(definitionCropId)` with `marketCrop(cropId)` while keeping `*`), and have
`#certificationPracticeReady` call that predicate for stand/history evidence instead of
`coveredCrops.includes(marketCrop(...))`.

**Positive regression.** A `winter_wheat` stand satisfies the practice gate and a specialty sale of winter wheat pays the premium.

**Negative regression.** A crop absent from the definition still fails both; `corn_early` still matches `corn`.

---

## CER-16 (Medium) — Certification readouts omit acres, fee and suspension end, and misdirect recovery

**Evidence (source-verified).** `src/farmbench/tools/registry/certification.ts#get_certifications`
(443-497) and `src/farmbench/engine/observe-views.ts#salesView` (1622-1659) publish no
`acres`, `feeCents`, `startedAt`/`certifiedAt`, `suspendedUntilDay/YearIndex` or
`certificationDaysUntilReinstatement`. `enablingTool` is `reinstate_certification` only
indirectly elsewhere; here it is `get_certifications` for a suspended or expired application
(486-495). `#certificationDaysRemaining` returns 0 while suspended. `get_programs` exposes no
certification state at all.

**Fix.** In `get_certifications`, add the application's `acres`, `feeCents`, `startedAt`,
`certifiedAt`, `expiresAt`, `suspendedUntilDay/YearIndex`, `daysUntilReinstatement` and the
proration basis, and branch `enablingTool`: `reinstate_certification` when suspended,
`log_certification_record` when certified and incomplete, `apply_certification` when expired,
`get_certifications` otherwise. Mirror the fields in `salesView`.

**Positive regression.** A suspended application names `reinstate_certification` and its suspension end; a certified incomplete one names `log_certification_record`.

**Negative regression.** A certified complete application still names `get_certifications` and shows no suspension fields.

---

## CER-17 (Medium) — `complianceRequirements` reports the stored status, contradicting derived status and the reinstate tool

**Evidence (source-verified).** `src/farmbench/engine/compliance.ts#complianceRequirements`
lines 972-990 use `application.status` for `status` and for the enabling tool, with `dueDay`
from `suspendedUntilDay ?? expiresAt?.day ?? startedAt.day`. `#certificationStatus`
(79-105) derives `certified` after a suspension lapses, but the stored field stays
`suspended` (nothing clears it; only `reinstateCertification` rewrites the application).
`reinstate_certification` (`tools/registry/compliance.ts` 1089-1103) refuses then with
"application is not suspended".

**Fix.** Resolve the definition and use `certificationStatus(application, definition, clock)`
in `#complianceRequirements`; skip the row (or show `certified`) once the derived status is
not suspended, and use the derived status for `enablingTool`. Year-scope the `dueDay`.

**Positive regression.** After the suspension end clock passes, `get_nmp_status` shows certified (no reinstatement hint) and `reinstate_certification` is not advertised.

**Negative regression.** During an active suspension the row still shows suspended with `reinstate_certification` and the end day.

---

## CER-18 (Medium) — `assign_task` still writes an evidence-free certification counter

**Evidence (source-verified).** `src/farmbench/tools/registry/labor.ts` lines 1441-1461: for
`kind === 'records_filing'` with `targetId` equal to an application id, it calls
`src/farmbench/engine/certifications.ts#recordCertificationPractice(state, target)` with no
evidence, which increments `recordCount` but appends nothing. `get_certifications` and
`salesView` display that counter beside `recordsComplete: false`.

**Fix.** In the labor handler, either require the same dated evidence as
`log_certification_record` or record only an operations-log entry, and derive `recordCount`
from `records.length` in `#recordCertificationPractice` so no writer can inflate it.

**Positive regression.** A bare `assign_task records_filing` leaves `recordCount` 0 and `recordsComplete` false.

**Negative regression.** A valid `log_certification_record` with corroborated evidence increments both.

---

## CER-19 (Medium) — `compile_audit_packet` reports skipped draws as passed and suspends without violation or fine

**Evidence (source-verified).** `src/farmbench/engine/labour-management.ts#applyCertificationInspection`
(441-505): on a draw miss for an incomplete claim it pushes the id into
`passedApplicationIds` (468-471) without records; on a hit it suspends (475-479) but records
no violation and posts no fine. `src/farmbench/tools/registry/labor.ts#compile_audit_packet`
(1863-1930) then emits `AUDIT_PASSED` when nothing was suspended. It also uses raw catalog
definitions (1873-1874).

**Fix.** Add `skippedApplicationIds` to the return, never call a skipped incomplete claim
"passed", and either delegate the caught case to the same outcome as
`auditCertificationsNight` (violation + fine) or state in the result that no fine is posted.
Pass `certificationsWithTransitional(...)`.

**Positive regression.** `audit_probability_pct: 0` yields `skippedApplicationIds: ['CERT-X']`, `passedApplicationIds: []`, and no suspension.

**Negative regression.** `audit_probability_pct: 100` yields suspension, one `certification_fraud` violation and one 50,000¢ fine, matching Night/sale.

---

## CER-20 (Medium) — Reinstatement records a failed audit as passed

**Evidence (source-verified).** `src/farmbench/engine/certifications.ts#reinstateCertification`
line 1007 sets `lastAuditPassed: true`. A search of current source shows this is the only
writer of `true`; a clean audit never runs when records are complete and so never sets it.
Paying the reinstatement fee therefore turns "failed audit" into "passed".

**Fix.** In `#reinstateCertification`, keep `lastAuditPassed: false` (or preserve the prior
value) and add `reinstatedAt`/`reinstatementCount` to
`CertificationApplicationState`; surface those instead of a false pass.

**Positive regression.** After reinstatement `get_certifications` shows `lastAuditPassed: false` and a reinstatement stamp.

**Negative regression.** A genuinely clean audit path can still report a pass if one is added; the suspension fields are gone after reinstatement.

---

## CER-23 (Medium) — Enrolled acres are bounded by total field acres, not eligible-crop acres

**Evidence (source-verified).** `src/farmbench/tools/registry/certification.ts` lines
137-152: `totalAcres = sum(state.fields.acres)` and only `acresValue > totalAcres` is
rejected. `src/farmbench/engine/certifications.ts#certificationPracticeReady` (441-524)
checks that *some* eligible crop exists but returns no eligible acreage. Premium proration
then scales with `application.acres`, so acres of ineligible fields still enlarge the cap.

**Fix.** Add `eligibleAcres` to `certificationPracticeReady` (sum of covered-crop field and base acres) and reject `acresValue > eligibleAcres` in the handler with `VALIDATION_ERROR` naming both numbers.

**Positive regression.** With 10 eligible corn acres and 30 other acres, enrolling 40 is refused; enrolling 10 succeeds.

**Negative regression.** A farm whose eligible acreage is all of its fields still enrols the full amount.

---

## CER-03 (Low) — Module header comment no longer describes the shared-sale reality (carried)

**Evidence (source-verified).** `src/farmbench/engine/certifications.ts` lines 1-5 describe
the module as if premiums and audits are a single shared lifecycle, while five crop-sale
settlement sites bypass it (CER-11) and the premium is per-sale prorated (CER-10).

**Fix.** Update the header to state the per-sale acreage proration, the list of settlement sites that resolve it, and that a claim is attemptable but priced by audit.

**Positive regression.** A doc test/comment check confirms the header names `resolveCertificationSale` and the proration.

**Negative regression.** The header still accurately says sales are never blocked.

---

## CER-07 (Low) — No expiry or renewal, yet a phantom expiry deadline is published (carried)

**Evidence (source-verified).** `src/farmbench/engine/certifications.ts#createCertificationApplication`
never sets `expiresAt`, and no lifecycle pass writes it (only `reinstateCertification`
carries an existing value). `src/farmbench/tools/registry/finance.ts#upcomingNamedDeadlines`
lines 307-319 publishes `certification_expiry:<certificationId>` at `certifiedAt + 365`
with `get_certifications`, keyed by certification id rather than application id. There is no
renewal action.

**Fix.** Either persist a published term into `expiresAt` at certification and add a renewal action, or delete the expiry deadline row. If kept, key it by `application.id` and point at the renewal tool.

**Positive regression.** A certified application has one expiry deadline at its real term, and a renewal tool exists.

**Negative regression.** An application without an expiry field produces no expiry deadline.

---

## CER-08 (Low, evidence) — No fixed-seed regression proves the premium reaches cash through the real sale handler

**Evidence (source-verified).** `tests/unit/entity-readiness/contractors-certification-auditor.test.ts`
CA-04 asserts `premiumPct`/`saleUnits`/`enrolledAcres`; the elevator test asserts the reported
`certificationPremiumPct: 9`. Neither asserts the cash delta against a same-seed no-certificate
control. (Tests were read, not run.)

**Fix.** Add one dispatcher-level regression on a fixed seed: certify, file two corroborated records, sell one covered lot, and assert `cashCents` delta equals the no-certification control plus the published premium cents; a second arm with a suspended claim asserts zero premium.

**Positive regression.** Cash delta reconciles to the premium.

**Negative regression.** An uncovered crop or suspended claim shows no premium in cash.

---

## CER-21 (Low) — Permanent `transition_completion` deadline for a zero-transition claim

**Evidence (source-verified).** `src/farmbench/engine/observe-alerts.ts#namedDeadlines`
lines 1044-1060 pushes the deadline for every non-expired `organic_transitional`
application at `certifiedAt ?? startedAt` and never checks the derived status. For a
zero-transition profile `certifiedAt === startedAt`, so the row is due on the enrolment day
and persists with a negative `daysUntil` forever. It is the only certification given this
row; the 3-year `organic` claim gets none.

**Fix.** Only push while `certificationStatus` is `applying` and `transition_years > 0`, using `certificationDaysRemaining`; drop the `organic_transitional`-only special case.

**Positive regression.** A certified zero-transition application publishes no transition deadline.

**Negative regression.** An applying multi-year `organic` application publishes one at its transition end.

---

## CER-22 (Low) — Two definition authorities drift, and some sale sites use neither

**Evidence (source-verified).** `src/farmbench/engine/certifications.ts#ORGANIC_TRANSITIONAL_DEFINITION`
has `crop_ids: ['*']`; the catalog row has 15 explicit ids.
`#certificationsWithTransitional` only appends the engine copy when the catalog lacks the id,
so in a normal run the catalog wins. `sell_spot`, `sell_direct`, `settle_elevator`, specialty
and livestock pass the raw catalog and never the fallback; in a catalog-less engine run an
application enrolled through `apply_certification` (which does use the fallback) would never
pay at those outlets.

**Fix.** Make the engine fallback byte-identical to the catalog row (or remove it and require the catalog), and use `certificationsWithTransitional` at every certification consumer.

**Positive regression.** In a bare-engine run with no catalog, enrol + covered sale still pays.

**Negative regression.** With the catalog present, `get_certifications` lists exactly one `organic_transitional` row with 15 crops.

---

## CER-24 (Low) — Annual records are not bounded to the application period

**Evidence (source-verified).** `src/farmbench/engine/certifications.ts#certificationRecordsComplete`
(594-625) counts a record for its `yearIndex` regardless of its absolute day relative to
`startedAt`; `#certificationEvidenceCorroborated` only rejects future dates. Work completed
before enrolment can be filed as the year's records.

**Fix.** Compare absolute ordinals (`yearIndex × 365 + day`) and require a record at or after `certificationOrdinal(startedAt)` (or document an explicit look-back rule).

**Positive regression.** A record dated before enrolment does not satisfy the audit.

**Negative regression.** A record dated on/after enrolment does.

---

## CER-25 (Low) — Certification invariant does not reconcile the counter, records or dates

**Evidence (source-verified).** `src/farmbench/engine/state/invariants-extra.ts#assertCertifications`
(899-955) checks shape, status enum, positive acres, safe fee, non-negative `recordCount`,
`startedAt` bounds and record shape. It does not check `recordCount <= records.length`,
`certifiedAt`/`expiresAt` order, suspension bounds, or that `records` is non-decreasing.

**Fix.** Add those checks (counter ≤ records, certifiedAt ≥ startedAt, expiresAt ≥ certifiedAt, suspension end ≥ startedAt, record ordinals in range) so a corrupt application fails at the boundary that owns it.

**Positive regression.** A state with `recordCount: 5` and one record is rejected.

**Negative regression.** The valid opening application still passes.

---

## CER-26 (Low) — `reinstate_certification` has no closed schema; its provider surface is the broad compliance vocabulary

**Evidence (source-verified + committed-artifact).** The tool
(`src/farmbench/tools/registry/compliance.ts` 1039-1189) reads `applicationId`/
`application_id`/`id`, but declares no `inputSchema`; `fallbackArgKeysFor` therefore exposes
`COMMON_TOOL_ARG_KEYS` plus the action. The committed `docs/reference/tools/compliance.json`
entry declares many keys the handler never reads (`applicationDay`, `cancelFeeCents`,
`dairyStatus`, `feeCentsPerUnit`, `filed`, `filed_acres`, `premiumChannel`, `seasonId`,
`weatherRecord`, ...), has `application_id` but not `applicationId`/`id`, and no required
argument.

**Fix.** Give `reinstate_certification` a closed `inputSchema` with
`applicationId`/`application_id`/`id` required (an `anyOf` alternative) and
`additionalProperties: false`, and audit the declared keys.

**Positive regression.** The provider schema shows the three accepted id spellings and rejects `cancelFeeCents` with `VALIDATION_ERROR`.

**Negative regression.** A call with `application_id` still reaches the handler.

---

## CER-27 (Low) — NAV values a sunk certification fee as an asset and a suspension as a liability

**Evidence (source-verified).** `src/farmbench/engine/scoring.ts#navCore` lines 861-870 add
`+feeCents` per certified application and `−feeCents` per suspended one; lines 943-946 apply
the haircut only to positive values, and `#FORCED_LIQUIDATION_HAIRCUTS.certification` is 0
with the comment "application fee, not a saleable asset". On the holding basis the fee is
therefore neutral at enrolment, but suspension swings NAV by 2×fee (from +fee to −fee). The
fee is a sunk cash cost with no resale.

**Fix.** Decide and document one treatment: if the fee is sunk, remove the bucket (and the
suspension liability); if it is a prepaid benefit, amortize it over the term and recognize an
impairment only once on suspension. Do not flip the sign of the same fee.

**Positive regression.** Enrol → suspend moves NAV by at most the impairment, not 2×fee, and a certified terminal run does not regain the fee as an asset.

**Negative regression.** Absent certification state still contributes exactly 0 to both bases.

---

## CER-28 (Low) — The published "certification premium" lens prices a market quote, not the certification path

**Evidence (source-verified + committed-artifact).** `src/farmbench/runner/lifecycle-drivers-environmental.ts`
lines 1272-1278 define `'23-certification-premium-farmer'` as a `marketLens` on
`market.corn premium` (560 vs 300). It never calls `resolveCertificationSale`, never enrolls
an application and never files a record, so the committed 120-lens artifact cannot regress
the certification premium.

**Fix.** Replace the market-price arm with a certification arm: same opening, one arm with a
filed `organic_transitional` application and complete records, the control without it, and
settle one covered sale; assert the NAV/cash delta is the premium.

**Positive regression.** Removing the application from the careful arm changes the delta.

**Negative regression.** A suspended application in the careful arm yields no premium.

---

## Counts

| Severity | Ids | Count |
|---|---|---|
| Critical | — | 0 |
| High | CER-10, CER-11, CER-12, CER-13 | 4 |
| Medium | CER-02, CER-14, CER-15, CER-16, CER-17, CER-18, CER-19, CER-20, CER-23 | 9 |
| Low | CER-03, CER-07, CER-08, CER-21, CER-22, CER-24, CER-25, CER-26, CER-27, CER-28 | 10 |
