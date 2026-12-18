# Findings and fixes - welfare certified

All findings are source-first against the current tree. No finding is
runtime-probed; none was established by running tests. Prior ids are preserved
where the same defect survives (`CER-02`, `CER-07`); new ids are `WEL-*`.

Severity counts: **Critical 0, High 3, Medium 8, Low 8.**

---

## WEL-01 - Welfare premium is not conditioned on current welfare (High, open)

**Evidence (source-verified).** `apply_certification` gates enrolment on
`certificationPracticeReady`, which for `category === 'welfare'` requires
`state.livestock.length > 0 && farmMeetsWelfareStandard(state)`
(`src/farmbench/engine/certifications.ts#certificationPracticeReady` L441-470).
After enrolment, `resolveCertificationSale` (L1039) and
`certificationPremiumPct` (L275) never read welfare again. `sellLivestockProduct`
applies the 8% premium before computing the welfare multiplier
(`src/farmbench/tools/livestock/registry-livestock-sales.ts` L921, L1226), and
no product-sale gate checks `WELFARE_MINIMUM_STANDARD` (`livestockSaleGate` has
no welfare rule; `milkOutletBlock` has no welfare input). Only
`processorDeliveryAcceptance` refuses below the floor on processor paths. The
certification status is clock-derived and is never revoked for a welfare drop.

**Problem.** An "Animal Welfare Certified" premium can be collected from a herd
that has fallen below the published welfare minimum, while a non-certified herd
at the same score only receives the welfare discount. The welfare standard is
checked once, at enrolment, and never again.

**Fix.** In `src/farmbench/engine/certifications.ts#resolveCertificationSale`,
add a welfare-category filter beside the local/CSA outlet filter: for
`definition.category === 'welfare'`, require the sale's source herd(s) to meet
`WELFARE_MINIMUM_STANDARD` from `src/farmbench/engine/livestock-welfare.ts`
(farm-wide `farmMeetsWelfareStandard` as the conservative fallback), skip the
claim when they do not, and set `premiumWithheldReason` naming the welfare
standard. Optionally add the same check to
`src/farmbench/engine/certifications.ts#auditCertificationsNight` so a welfare
drop is auditable.

**Regression scenarios.**
- Positive: a welfare-certified farm sells eggs from a herd at welfare score
  20; the sale pays no welfare-certification premium and returns a withheld
  reason naming the welfare standard.
- Negative: the same farm with a herd at score 80 pays exactly 8%.

---

## WEL-02 - Reinstatement destroys dated records and promises an immediate premium (High, open)

**Evidence (source-verified).** `src/farmbench/engine/certifications.ts#reinstateCertification`
(L974-1015) rebuilds the application from an explicit field list that omits
`records`, while keeping `recordCount`, and sets `lastAuditPassed: true` with no
audit. `src/farmbench/tools/registry/compliance.ts#reinstate_certification`
(L1042-1186) charges the full per-acre fee and its description says "the
certified status and premium are restored immediately". But
`certificationRecordsComplete` (L594) reads `application.records`, so after a
suspension (which only happens when records were incomplete) the premium stays
withheld. `assertCertifications` does not compare `recordCount` with
`records.length`, so the inconsistent state passes invariants.

**Problem.** A paid recovery action silently deletes the persisted evidence it
is supposed to recover and advertises a premium restoration that the sale path
will refuse.

**Fix.** In `reinstateCertification`, carry `records` through (and keep
`recordCount === records.length`), or explicitly reset both and return a
`recordsRequired` flag; remove the unconditional `lastAuditPassed: true`.
Correct the tool description in
`src/farmbench/tools/registry/compliance.ts#reinstate_certification` to say the
premium returns only when records are complete.

**Regression scenarios.**
- Positive: a suspended application with one dated record is reinstated; the
  records survive and a following covered sale pays 8%.
- Negative: a suspended application with no records is reinstated; the premium
  is still withheld with `log_certification_record` as the enabling tool.

---

## WEL-03 - Tiny acreage rounds the fee to zero and crashes as a harness error (High, open)

**Evidence (source-verified).**
`src/farmbench/engine/certifications.ts#createCertificationApplication`
(L852-888) computes `feeCents = Math.round(fee_cents_per_acre * acres)` and
rejects only `feeCents < 0`; `0.0001` acres gives `0`. The
`apply_certification` schema allows any number `> 0` and the handler accepts it
up to total acres (`src/farmbench/tools/registry/certification.ts` L141-152).
The cash check `cash < 0` passes, then `postLedgerEntry` throws
`TypeError('ledger entry amount must be a positive safe integer')`
(`src/farmbench/engine/ledger.ts#validatePostingEntries` L664-681). The
dispatcher classifies an untyped `TypeError` as `HARNESS_ERROR` with
`harness: true`, records a harness fault, and can fail the attempt
(`src/farmbench/tools/tool-codes.ts#classifyToolError` L1017-1031;
`src/farmbench/runner/dispatcher.ts` L1555-1574). The same zero-fee path exists
in `certificationReinstatementFeeCents` (L955).

**Problem.** A schema-valid agent argument produces a harness fault instead of a
specific validation refusal.

**Fix.** In `createCertificationApplication` and
`certificationReinstatementFeeCents`, reject `feeCents < 1` with a
`RangeError`/`FarmBenchValidationError`; in
`src/farmbench/tools/registry/certification.ts#apply_certification` and
`src/farmbench/tools/registry/compliance.ts#reinstate_certification`, pre-check
the rounded fee and return `VALIDATION_ERROR` with `minimumAcres` (or
`minimumFeeCents`) before any ledger post.

**Regression scenarios.**
- Positive: `apply_certification {certification:'welfare_certified', acres:0.0001}`
  returns `VALIDATION_ERROR` with no harness fault and unchanged state.
- Negative: `acres: 1` still enrolls for 1,500 cents.

---

## CER-02 - Premium proration disclosure is still missing at most outlets (Medium, open, prior id)

**Evidence (source-verified).** `CertificationSaleOutcome` carries
`prorationBasis` and `saleUnits` (`src/farmbench/engine/certifications.ts`
L1018-1032, L1095-1099), but only the forage sale publishes it
(`src/farmbench/tools/registry/markets.ts` L895). `sellLivestockProduct`
(L1588), `send_to_processing` (L1971), `sell_spot`
(`markets-tool-sell-spot.ts` L921), `market-channels.ts` (L1353), `logistics.ts`
(L2090) and `markets-specialty.ts` (L1782) publish the percentage but not the
basis or an applied-cents line.

**Problem.** An agent cannot audit why a percentage became a particular cash amount, and the welfare premium's deliberate non-proration by acreage is only visible in `get_certifications` prose.

**Fix.** In each sale result that calls `resolveCertificationSale`, publish
`certificationProrationBasis` and a `certificationPremiumCents` line computed as
settled-with-premium minus settled-without.

**Regression scenarios.**
- Positive: for a covered welfare egg sale the reported premium cents equals
  the cash delta and the basis says the livestock premium is not
  acreage-prorated.
- Negative: with no certification both fields are absent and cash is unchanged.

---

## CER-07 - Annual records under a permanent certification; expiry advertised but never enforced (Medium, open, prior id)

**Evidence (source-verified + committed-artifact).** No writer sets
`CertificationApplicationState.expiresAt` (only `reinstateCertification`
preserves it, L998-1000). `certificationStatus` (L79) checks it, but it is never
set. `src/farmbench/tools/registry/finance.ts#upcomingNamedDeadlines` L307-319
nevertheless advertises `certification_expiry:<id>` at `certifiedAt + 365`, and
`src/farmbench/engine/observe-alerts.ts` L759-782 has an expiry branch gated on
`expiresAt` that can never fire. `certificationRecordsComplete` keeps requiring
one record for every year since the start, so a permanent certification accrues
an ever-growing annual obligation without renewal.

**Problem.** Two authorities disagree about whether a certification expires; the agent sees an expiry deadline that nothing enforces and no way to renew.

**Fix.** Either write `expiresAt` at certification (for example start + 365) and
add a renewal action that re-charges the fee, or remove the synthetic expiry
deadline from `upcomingNamedDeadlines` and the dead observation branch, and
document status as permanent. Do not leave both.

**Regression scenarios.**
- Positive: a certified application expires on the advertised day and can be
  renewed once for a posted fee.
- Negative: a suspended application cannot renew, and no expiry deadline is
  shown before certification.

---

## WEL-04 - Livestock premium is decoupled from the enrolled acreage that prices the fee (Medium, open)

**Evidence (source-verified).** `apply_certification` accepts `acres` from a
positive number up to total field acres and defaults to all 40
(`src/farmbench/tools/registry/certification.ts` L137-152). The fee is
`fee_cents_per_acre * acres` (`certifications.ts` L861). For welfare (and
grass-fed), `certificationPremiumPct` deliberately ignores `saleUnits` because
`isLivestockProductCertification` is true, so the full 8% applies to every
covered product sale (`certifications.ts` L324-331; L1090-1099). A 1-acre
enrolment therefore buys the same premium as a 40-acre one.

**Problem.** The only thing acreage controls is the cost, and the cheapest
choice is always 1 acre (or the smallest acreage that still yields a non-zero
fee). The commitment does not scale with the benefit.

**Fix.** Pick one basis and enforce it: a flat program fee for
livestock-product certifications in the catalog (and ignore acres for the fee),
or a state-derived proration of the livestock premium by a published capacity
basis, or require welfare enrolment acres to cover the farm's livestock
enterprise acres. The first is the smallest change and keeps the existing
"full published premium" semantics.

**Regression scenarios.**
- Positive: enrolling welfare at 1 acre on a 40-acre farm does not pay a larger
  premium than enrolling 40 acres (flat fee), or pays at most 1/40 of it
  (proration).
- Negative: a 40-acre enrolment still pays the full published 8% on a covered
  sale.

---

## WEL-05 - Certification premium and welfare standing are missing from several live-head outlets (Medium, open)

**Evidence (source-verified).** `resolveCertificationSale` is called in
`sellLivestockProduct` (`registry-livestock-sales.ts` L921) and
`send_to_processing` (`markets.ts` L1855). It is not called by
`manageLivestockDepth` `processor_delivery`
(`registry-livestock-depth.ts` L512-903), `sellLivestock`
(`registry-livestock.ts` L2720) or `cull_livestock`
(`animal-care.ts` L978-1150). `recordWelfareReputation` is called only in
`send_to_processing` (`markets.ts` L1915).

**Problem.** Two processor/live-head outlets settle covered animal products without the same certification gates, so the premium (and welfare standing) depends on which tool the agent chooses. `processor_delivery` is a processor outlet and is the clearest parity break; it is dispatched but not advertised.

**Fix.** In `manageLivestockDepth`'s `processor_delivery` branch call
`resolveCertificationSale` with `processorOutlet: true` and
`recordWelfareReputation` after settlement; either do the same in `sellLivestock`
and `cull_livestock` or document them as non-processor outlets and exclude them
explicitly from welfare coverage. Add `processor_delivery` to
`MANAGE_LIVESTOCK_ACTIONS` or remove the hidden branch.

**Regression scenarios.**
- Positive: `manage_livestock action=processor_delivery` on a certified farm reports the 8% premium and a processor-standing delta.
- Negative: an auction sale reports neither, and a non-covered product still pays no certification premium.

---

## WEL-06 - Sales observation publishes feed crops as covered and a one-year expected count (Medium, open)

**Evidence (source-verified).** In
`src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`
(L1622-1659), the certification slice sets `cropIds: [...(definition?.crop_ids ?? [])]`
and `expectedRecords = definition?.annual_record_requirement ?? 0`. For
welfare, `crop_ids` are the six feed crops that `certificationCoversCrop`
refuses, while the covered `product_ids` are absent. `expectedRecords` ignores
the year multiplier in `certificationExpectedRecords` (L337-352), which
`recordsComplete` does use: in year 1 the slice can show `expectedRecords: 1`
while `recordsComplete` demands 2.

**Problem.** The slice contradicts the coverage and completeness authorities it claims to summarize.

**Fix.** Use `certificationExpectedRecords(application, definition, clock)` and
publish `productIds` (and, for livestock programs, either omit `cropIds` or
filter them through `certificationCoversCrop` with a `feedCrops: true` label).

**Regression scenarios.**
- Positive: in year 1 a welfare slice reports `expectedRecords: 2` and lists
  `eggs`/`milk` as covered, with no corn.
- Negative: in year 0 it reports `expectedRecords: 1`.

---

## WEL-07 - Field-work record evidence is dead for field history and matches a due day, not completion (Medium, open)

**Evidence (source-verified).**
`src/farmbench/engine/certifications.ts#certificationEvidenceCorroborated`
(L533-575) reads `(entry as { day?: number }).day` from `fieldHistory`, but
`src/farmbench/engine/state/field-state.ts#FieldHistoryEntry` (L433) is
`{cropId, yearIndex, yieldPerAcre?}` - no day - so the branch is always false.
It then accepts a completed work order only when
`order.dueDay === evidence.day && order.dueYearIndex === evidence.yearIndex`,
so a record dated the actual completion day is refused when the order was due
earlier, and a record dated the due day is accepted even if the work completed
later. The committed test
`tests/unit/admin-fixes-certification.test.ts` (C-04, "a field-history entry
on the declared year corroborates the record") expects the dead branch to
succeed.

**Problem.** The documented "completed field work on or before the declared day" contract is not what the code checks.

**Fix.** Persist and read a real completion day (extend `WorkOrderEffectData`
or the operations-log row), match `evidence.day/yearIndex` to it, and delete the
`(entry as {day?: number})` cast. Correct the C-04 test to assert the real
contract.

**Regression scenarios.**
- Positive: an order completed on day 10 corroborates a day-10 record.
- Negative: an active order, or an order completed day 12, does not corroborate
  a day-10 record.

---

## WEL-08 - A lapsed suspension leaves stale stored status and misleading recovery hints (Medium, open)

**Evidence (source-verified).** `certificationStatus` derives `certified` once
`suspendedUntil` passes (`certifications.ts` L79-105), but nothing clears
`status:'suspended'` or the `suspendedUntil*` fields.
`src/farmbench/engine/compliance.ts#complianceRequirements` L972-990 reads the
stored `application.status`, and `src/farmbench/engine/observe-alerts.ts`
L759-782 keeps emitting `certification_reinstatement` while
`suspendedUntilDay` is present. `reinstate_certification` refuses because the
derived status is `certified` (`compliance.ts` L1089-1104).

**Problem.** After a suspension lapses (multi-year run), the agent is told to use a tool that refuses, and the compliance row never converges.

**Fix.** Clear the suspension fields on the first Night at/after
`suspendedUntil` (a small certification maintenance pass in
`settlementSweepsNight`), or make every reader use
`certificationStatus`/`certificationStatusFromState` and suppress the alert
when the derived status is not `suspended`.

**Regression scenarios.**
- Positive: the Night after the suspension deadline, the requirement row names
  `log_certification_record` and no reinstatement deadline is emitted.
- Negative: before the deadline the row still names `reinstate_certification`.

---

## WEL-09 - One caught claim zeroes every certification premium on the sale (Medium, open)

**Evidence (source-verified).**
`src/farmbench/engine/certifications.ts#resolveCertificationSale` computes
`paidPct = fraudCaught ? 0 : premiumPct` (L1181) after auditing every active
covered claim. A complete welfare claim and an unrelated incomplete organic
claim on the same sale therefore both pay zero when the organic draw fires.

**Problem.** A complete claim loses its premium because another program's
paperwork is missing.

**Fix.** Track rates per application and zero only the audited/incomplete ones;
return the best remaining complete rate. Keep the fine and suspension on the
caught claim.

**Regression scenarios.**
- Positive: welfare complete + organic incomplete caught by the draw still
  pays the welfare 8%.
- Negative: welfare itself incomplete pays 0.

---

## WEL-10 - Welfare card omits the next enabling tool and any due/payment date (Low, open)

**Evidence (source-verified).** `src/farmbench/engine/observe-views.ts#welfareCertificationView`
(L1102-1157) publishes status, terms, records and herds but no `enablingTool`,
`dueDates` or payment basis, unlike `get_certifications` (L486-496) and the
sales slice.

**Problem.** A text-only agent must infer the next step from prose.

**Fix.** Add `enablingTool` (`apply_certification` when no application,
`log_certification_record` when certified-but-incomplete, `sell_product` when
complete) and a `paymentBasis: 'premium at covered sale'` field.

**Regression scenarios.**
- Positive: an enrolled incomplete application names `log_certification_record`.
- Negative: a complete application names `sell_product`, and no card is emitted
  with neither herds nor application.

---

## WEL-11 - Advertised audit schedule lists days the Night pass will never audit (Low, open)

**Evidence (source-verified).**
`src/farmbench/tools/registry/certification.ts#seededAuditSchedule` (L42-74)
loops all 365 days and publishes every firing day for the application, but
`auditCertificationsNight` attempts at most one Night audit per application-year
(the `certification_audited:<id>:<year>` marker, `certifications.ts` L776-783),
and only while the application is active. The same schedule is shown for
suspended or complete applications.

**Problem.** The readout overstates audit exposure and disagrees with the live pass.

**Fix.** Derive the schedule from the same once-per-application-year rule (the
first eligible Night day) or return `oncePerApplicationYear: true`; return no
days when the derived status is not `certified` or records are complete.

**Regression scenarios.**
- Positive: an incomplete certified application shows exactly the one eligible audit day.
- Negative: a complete or suspended application shows none.

---

## WEL-12 - `log_certification_record` handler-surface table claims an argument it never reads (Low, open)

**Evidence (source-verified).**
`src/farmbench/tools/input-schema-fallbacks.ts#CROSSFIX_HANDLER_ARG_KEYS`
(L96-103) lists `certificationId`/`certification_id` for
`log_certification_record`, but the handler (`registry/certification.ts`
L283-387) never reads them. The tool's hand-written schema does not declare
them, so an agent cannot send them, but `ignoredArgPolicyReport` would classify
them as honoured.

**Problem.** The policy report lies about the handler surface.

**Fix.** Remove those keys from `CROSSFIX_HANDLER_ARG_KEYS`, or make the handler
resolve the application by certification id and echo the value.

**Regression scenarios.**
- Positive: supplying `certificationId` is rejected or echoed, never silently ignored.
- Negative: `applicationId` still files a record.

---

## WEL-13 - Suspended applications carry `-fee` NAV on top of the already-paid fee (Low, open)

**Evidence (source-verified + committed-artifact).**
`src/farmbench/engine/scoring.ts#computeDetailedNav` L861-870 adds
`+application.feeCents` for a certified application and
`-application.feeCents` for a suspended one. The fee cash was already paid at
enrolment. `tests/unit/admin-fixes-certification.test.ts` CA-10 asserts
`+15,000` / `-15,000`.

**Problem.** A suspension produces a 2x-fee NAV swing relative to the certified state. It may be an intended penalty, but it is an unnamed liability that is not a real obligation.

**Fix.** Decide the policy explicitly: suspended contributes `0` (write the
intangible down) or a separately named, documented penalty bucket; update
`NAV_BUCKET_BASES`, the CA-10 test and the welfare stage-8 reconciliation. Do
not book an unlabeled negative asset.

**Regression scenarios.**
- Positive: a suspended application moves NAV by the fee once (cash), not twice.
- Negative: a certified application still contributes its fee and an absent one
  contributes 0 (today's CA-10 positives).

---

## WEL-14 - Observation views import the shipped catalog JSON statically instead of the run bundle (Low, open)

**Evidence (source-verified).** `src/farmbench/engine/observe-views.ts` L1
imports `certifications.json` directly, and the welfare card reads
`marketsCatalog` for processor outlets (`welfareCertificationView` L1106,
L1143). `resolveCertificationSale` and the tools read the loaded
`context.catalog`.

**Problem.** If the run's bundle differs from the shipped file (a catalog edit
or a custom bundle), observation and settlement disagree.

**Fix.** Thread the loaded certification/markets tables into
`welfareCertificationView`/`grassFedCertificationView` (from the observation
context) rather than importing JSON.

**Regression scenarios.**
- Positive: a catalog with a changed welfare premium shows the changed value in
  the card and pays the same value at sale.
- Negative: the shipped catalog produces today's unchanged card.

---

## WEL-15 - Record append is not capped to the invariant's 2,000-record bound (Low, open)

**Evidence (source-verified).**
`src/farmbench/engine/certifications.ts#recordCertificationPractice` (L891-926)
appends without a cap, while
`src/farmbench/engine/state/invariants-extra.ts#assertCertifications`
(L930-952) rejects more than 2,000 records. The 2,001st record commits and then
fails the next validated Night as a harness fault.

**Problem.** An agent can drive the state past its own invariant.

**Fix.** In `recordCertificationPractice`, refuse at the cap with a specific
code (`RECORD_LIMIT_REACHED`) and return the unchanged state; surface it in the
tool data.

**Regression scenarios.**
- Positive: the 2,001st record is refused without mutation and with a specific code.
- Negative: the 2,000th is accepted.

---

## WEL-16 - Duplicate certification records are accepted (Low, open)

**Evidence (source-verified).** `recordCertificationPractice` has no dedupe
key; the same field/herd, day, year and kind can be filed repeatedly, and each
copy raises `recordCount` and counts toward the annual requirement.

**Problem.** Annual evidence can be satisfied by copies of one day's work (matters for programs with `annual_record_requirement > 1`; welfare is 1).

**Fix.** Dedupe on `(fieldId ?? herdId, yearIndex, day, kind)` and return
`DUPLICATE_RECORD` without incrementing.

**Regression scenarios.**
- Positive: filing the same day/kind twice is refused.
- Negative: two distinct days are both retained.

---

## WEL-17 - Certification refusals without enabling tools (Low, open, accepted baseline)

**Evidence (source-verified + committed-artifact).**
`apply_certification` returns `CONFIRM_REQUIRED` (L163-179) and
`FIELD_PRACTICE_INELIGIBLE` (L180-187) with no `enablingTool`. Both are accepted
debt in `scripts/enabling-tools-baseline.json` L109-110.

**Problem.** A refused welfare enrolment does not name the tool that resolves it.

**Fix.** Add `enablingTool: 'get_certifications'` to `CONFIRM_REQUIRED` and
`enablingTool: 'get_herd_status'` (or `manage_livestock` inspect) to
`FIELD_PRACTICE_INELIGIBLE`, then shrink the baseline.

**Regression scenarios.**
- Positive: a low-welfare refusal names a registered tool.
- Negative: the baseline loses exactly those two entries and no others.
