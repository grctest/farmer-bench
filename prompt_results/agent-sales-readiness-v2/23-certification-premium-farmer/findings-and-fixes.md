# Findings and fixes - certification premium

Severity: **High** = blocks the persona or mints/loses material value; **Medium** =
reachable but wrong, unobservable or self-defeating; **Low** = provenance, evidence or
latent-authority debt.

Every finding names its `file#symbol` and either the live-caller chain that reaches it or a
fixed-seed probe result. No test suite was run in this audit.

---

## F-01 (High) - Certification premium is prorated by enrolled acres over sale units

**Where:** `src/farmbench/engine/certifications.ts#certificationPremiumPct` (proration at
lines 324-331), read by `#resolveCertificationSale` (1114-1150).

**Chain:** `sell_spot` (`tools/registry/markets-tool-sell-spot.ts:390-401`),
`sell_direct` (`tools/registry/market-channels.ts:1179-1190`), `settle_elevator`
(`tools/registry/logistics.ts:1866-1876`), `settle_specialty_contract`
(`tools/registry/markets-specialty.ts:1741-1779`), `sell_forage`
(`tools/registry/markets.ts:854-868`), `sell_product`/processor delivery
(`tools/livestock/registry-livestock-sales.ts:921-934`,
`tools/registry/markets.ts:1855-1869`) -> `resolveCertificationSale` ->
`certificationPremiumPct` -> settled price -> cash.

**Observed:** `rate = definition.premium_pct * Math.min(1, application.acres / saleUnits)`.
Every crop caller passes a product quantity (bu, lb, kg, bunch) as `saleUnits`, while
`acres` is land. The units are not convertible, so the result is arbitrary. With 40 acres
enrolled and a 1,000 bu corn sale the 9% transitional rate becomes 0.36%; a 7,200 bu harvest
pays about 0.05%. Selling 40 bu at a time pays the full 9% on every ticket, with no annual
cap, so the economically best strategy is to enrol the minimum 1 acre and split every sale
into 1-unit lots. Livestock-product claims deliberately bypass proration
(`saleUnits = undefined` for `isLivestockProductCertification`, lines 322-326), which shows
the proration is not intended as a volume cap.

**Impact:** the persona's whole edge is mispriced. A normal certified farm pays a $15/acre
fee and earns less than the fee; a split-lot seller can mint the full headline rate. The
published readouts (`get_certifications` line 457, sales observation
`observe-views.ts:1654`) show the headline 9%, not the effective rate, so an agent cannot
even see the number it will be paid.

**Fix:** make the basis dimensionally coherent inside `certificationPremiumPct`: prorate by
acre-equivalents (`acres * expectedYieldPerAcre` from state) or cap the premiumable quantity
at `acres * expected yield`, not by raw sale quantity. Keep the livestock bypass. Add a
per-application, per-year premium cap so splitting a lot cannot multiply the premium, and
publish `effectivePremiumPct` in `resolveCertificationSale`'s result and in the
`get_certifications`/sales-observation rows.

**Acceptance:** 100 enrolled acres selling 18,000 bu pays the full published rate once; 1 acre
selling 18,000 bu pays ~1/100 of it; two 40-bu sales pay no more in total than one 80-bu sale;
a livestock-product sale is unchanged. **Negative:** a suspended application still pays 0.

---

## F-02 (High) - Audit draws are scheduled before records can exist and re-roll per sale day

**Where:** `src/farmbench/engine/certifications.ts#auditCertificationsNight` (marker check
776-783, draw 785-790), `#certificationAuditFires` (630-649), `#resolveCertificationSale`
(audit loop 1154-1180); Night hook `src/farmbench/engine/finance/lending-night.ts:132-144`.

**Chain:** Night pass -> `settlementSweepsNight` -> `auditCertificationsNight` for every
active application. Sale path -> `resolveCertificationSale` for every active application
covering the sold crop.

**Observed:** the yearly audit marker is written the first Night an active application has
incomplete records - normally the enrolment Night, because `certificationRecordsComplete`
needs `annual_record_requirement` corroborated records and no work is complete on day 1. The
single 35% draw for the year is taken then, regardless of records filed later; a diligent
agent that files records on day 2 cannot prevent the day-1 suspension. Separately, the sale
path does not read that marker, so after a skipped Night draw it re-draws the same 35% on
every sale day until records are complete: the season probability is `1 - 0.65^saleDays`,
not 35%.

**Fixed-seed probe (seed `1`, transitional application `CERT-0-1-1`):**

| day | `uniform('1','events',day,JSON.stringify([0,'night','certification','CERT-0-1-1']),0)` | draw < 0.35 |
|---|---|---|
| 1 (Night audit) | 0.4694 | skip |
| 2 | 0.5315 | skip |
| 3 | 0.0324 | **FIRE** |
| 5 | 0.0609 | **FIRE** |
| 10 | 0.2830 | **FIRE** |

So under `--seed 1` a day-3 sale with incomplete records is caught deterministically, even
though the Night audit skipped on day 1. Reproduce with
`bun -e "import { uniform, rngPhaseCoordinate } from './src/farmbench/core/rng.ts'; console.log(uniform('1','events',3,rngPhaseCoordinate(0,'night','certification','CERT-0-1-1'),0))"`.

**Impact:** suspension is effectively forced for any agent that sells before records are
complete, and the day-1 draw makes 35% of seasons fail before any action. The mechanic is
"seeded audits", but the schedule is not the published annual probability.

**Fix:** give the application a published audit window (for example a grace period of N days
after enrolment, or the first Night after the record deadline) and take one draw per
application-year; share the same persisted marker between the Night and sale paths so a
skipped draw is not re-rolled. Surface the window and the remaining audit risk in
`get_certifications`.

**Acceptance:** filing the required records before the window closes prevents suspension;
one application-year produces at most one draw across both surfaces; a day-1 enrolment is not
audited before it can file anything.

---

## F-03 (Medium) - Paid reinstatement drops filed records and stamps a false pass

**Where:** `src/farmbench/engine/certifications.ts#reinstateCertification` (990-1008), called
by `reinstate_certification` (`tools/registry/compliance.ts:1042-1187`).

**Chain:** `reinstate_certification` -> `certificationReinstatementFeeCents` -> ledger fee ->
`reinstateCertification` -> persisted application -> next `certificationRecordsComplete`
(read by both `resolveCertificationSale` and `get_certifications`).

**Observed:** the rebuilt application copies id, definition, dates, acres, fee, `recordCount`
and the audit year, but **not** `records`; and it hard-codes `lastAuditPassed: true`. The fee
is charged, the status returns to certified, yet the next sale sees `records.length === 0`
and withholds the premium again, and the readout claims an audit passed that in fact failed.
`recordCount` also stays inflated relative to the emptied evidence list.

**Impact:** the only recovery path after a suspension charges the fee without restoring
compliance, and misreports the audit history; the premium stays withheld until the agent
re-files.

**Fix:** build `restored` as `{ ...application, lastAuditPassed: false }` and delete
`suspendedUntilDay`/`suspendedUntilYearIndex` explicitly rather than reconstructing the
object field by field; set `lastAuditPassed` to
`certificationRecordsComplete(application, definition, clock)` and return that in the tool
data.

**Acceptance:** after reinstatement the record list is unchanged, `recordsComplete` is the
same as before the fee, and `lastAuditPassed` is true only if it was true.

---

## F-04 (Medium) - Duplicate records satisfy the annual record requirement

**Where:** `src/farmbench/engine/certifications.ts#recordCertificationPractice` (908-925)
appends evidence with no uniqueness check; `#certificationRecordsComplete` (606-624) counts
rows per year.

**Chain:** `log_certification_record` (`tools/registry/certification.ts:258-388`) ->
`certificationEvidenceCorroborated` (one real work order) -> `recordCertificationPractice`
(twice with identical evidence) -> `certificationRecordsComplete` true -> premium eligible.

**Observed:** two filings with the same `fieldId`, `kind`, `day` and `yearIndex` count as the
two required annual records for `organic_transitional`. The "record-heavy" programme is
therefore satisfied by one completed field operation and two identical calls.

**Fix:** key records by `(fieldId|herdId, kind, yearIndex, day)` and refuse or ignore exact
duplicates; count distinct evidence keys in `certificationRecordsComplete`.

**Acceptance:** one work order filed twice yields `recordsComplete: false` for
`annual_record_requirement: 2`; two distinct operations pass.

---

## F-05 (Medium) - A skipped Night audit is recorded as a failed audit

**Where:** `src/farmbench/engine/certifications.ts#auditCertificationsNight` (791-812).

**Observed:** for every application with incomplete records the map writes
`lastAuditYearIndex` and `lastAuditPassed: false` **before** testing `drawFires`; the
`!drawFires` branch then only pushes the id into `skippedAuditApplicationIds`. A skip is
therefore indistinguishable from a failed audit in state and in `get_certifications`
(`lastAuditPassed: false`), while nothing is suspended.

**Fix:** write `lastAuditPassed: false` and `lastAuditYearIndex` only after `drawFires` is
true; for a skip, persist a distinct `lastAuditSkippedYearIndex` (or leave the audit fields
untouched) and expose it as `lastAuditOutcome: 'skipped'`.

**Acceptance:** a skipped draw leaves `lastAuditPassed` unchanged and reports a skip; a fired draw reports a failure and a suspension.

---

## F-06 (Medium) - Field-history corroboration arm is structurally dead

**Where:** `src/farmbench/engine/certifications.ts#certificationEvidenceCorroborated`
(563-573) reads `(entry as { day?: number }).day`; `src/farmbench/engine/state/field-state.ts#FieldHistoryEntry`
(432-437) is `{ cropId, yearIndex, yieldPerAcre? }` - no `day`.

**Chain:** `log_certification_record` -> `certificationEvidenceCorroborated` -> field-history
branch (always `undefined`). Only the completed-work-order branch (567-573) and herd
procedures can corroborate.

**Observed:** the documented field-history evidence path cannot match, so a harvest-day record
is rejected unless the agent finds a work order with the same `dueDay`/`dueYearIndex`. The
doc comment (526-532) advertises field history as evidence.

**Fix:** persist the completion day on the history row at harvest (or match `yearIndex` plus
a recorded operation-day list), or delete the branch and correct the doc comment. Do not
leave a documented evidence path that cannot match.

**Acceptance:** a record dated to a harvest day is accepted; a future or non-work day is still
rejected.

---

## F-07 (Medium) - Certification expiry has no writer, so a certificate never expires or renews

**Where:** `src/farmbench/engine/state/compliance-state.ts#CertificationApplicationState`
(`expiresAt` at line 25) is read by `certifications.ts#certificationStatus` (94-98) and
`#certificationStatusFromState` (128-132) and by `observe-alerts.ts` (762-768), but no code
writes it (`createCertificationApplication`, 852-888, sets only `certifiedAt`).

**Chain:** `apply_certification` -> `createCertificationApplication` (no expiry) ->
`certificationStatus` expiry branch unreachable -> `expired` status never occurs ->
`ALREADY_ENROLLED` (`tools/registry/certification.ts:122-136`) blocks re-enrolment forever.

**Fix:** write a published term at enrolment (for example `certifiedAt + 365`), add a renewal
action that extends it when records are complete, or remove `expiresAt` and the alert branch
and document perpetual status.

**Acceptance:** a past-term application reports `expired` and can re-enrol; an in-term one stays certified and cannot duplicate-enrol.

---

## F-08 (Medium) - Outlet eligibility is enforced only for `local_csa`, and a boolean outlet unlocks everything

**Where:** `src/farmbench/engine/certifications.ts#certificationPremiumPct` (307-315),
`#resolveCertificationSale` (1074-1083), `#certificationOutletMatches` (583-590).

**Observed:** the outlet's declared `requires_certification` value is compared to the
definition only when `definition.id === 'local_csa'`. An organic, transitional, welfare or
grass-fed claim pays at a channel that declares a different certification. And
`certificationOutletMatches` returns true for every definition when the outlet value is
boolean `true`. Production callers pass strings today
(`tools/registry/market-channels.ts:1186-1188`), but the boolean is a latent universal
unlock.

**Fix:** apply outlet matching for every definition that declares an outlet scope (or
document channel-neutrality explicitly per category) and delete the boolean branch so only
the catalog string can open an outlet-gated premium.

**Acceptance:** a channel requiring `local_csa` pays no organic/welfare premium; an
unrestricted elevator sale still pays; `outletRequiresCertification: true` unlocks nothing.

---

## F-09 (Medium) - The certification fee is carried as a NAV asset and subtracted twice on suspension

**Where:** `src/farmbench/engine/scoring.ts` `certificationNavCents` (861-870), haircuts at
1073-1075 (`0` forced) and 1105 (`1` holding); consumed by `assembleNav` (943-946) and the
total (969).

**Observed:** enrolment debits `marketing` and credits cash, then holding NAV adds the same
`feeCents` as an asset; a suspension adds `-feeCents` on top of the already-paid cash, so a
suspension moves NAV by twice the fee relative to the pre-enrolment state. A certification
has no sale outlet, which is exactly why the forced basis haircuts it to zero.

**Fix:** value a certification at zero in both bases (or document the intangible
treatment), and on suspension do not subtract a fee that was already expensed; if a
suspension penalty is intended, make it an explicit, published penalty rather than a second
fee.

**Acceptance:** enrolment changes NAV only by the cash outflow; suspension shows one
published penalty, not a second fee.

---

## F-10 (Medium) - Readouts publish the headline premium, not the effective paid rate

**Where:** `src/farmbench/tools/registry/certification.ts#certificationToolEntries`
`get_certifications` (457 `premiumPct: definition.premium_pct`); sales observation
`src/farmbench/engine/observe-views.ts:1654` (`premiumPct: definition?.premium_pct`).

**Observed:** the readout always shows the definition's `premium_pct` (9% transitional),
even when the application is suspended or its records are incomplete - in which case the
sale path pays 0 - and even though the paid rate is the prorated F-01 value. The
`certificationActivationNote` and status are honest, but the number beside them is not the
number settlement uses.

**Fix:** publish `effectivePremiumPct` from the same `certificationPremiumPct` call
(including `requireRecords`) and label the headline as `publishedPremiumPct`; include the
withheld reason in the row.

**Acceptance:** a suspended or record-incomplete application shows 0 effective premium; a
100-acre / 1,000-bu sale shows the same prorated rate the ticket pays.

---

## F-11 (Low) - Transitional organic has two definitions and sale paths disagree on appending it

**Where:** `src/farmbench/engine/certifications.ts#ORGANIC_TRANSITIONAL_DEFINITION` (25-37,
`crop_ids: ['*']`) versus `src/farmbench/catalog/data/certifications/certifications.json`
(33-61, explicit crop list); `#certificationsWithTransitional` (175-184).

**Observed:** the catalog row shadows the constant today. But `apply_certification`,
`reinstate_certification`, `sell_forage` and `send_to_processing` append the constant
(`tools/registry/certification.ts:37-39`, `compliance.ts:1068-1070`,
`markets.ts:856-858`, `1857-1859`), while `sell_spot`, `sell_direct`,
`settle_elevator`, `settle_specialty_contract` and `sell_product` pass the raw catalog
(`markets-tool-sell-spot.ts:390-391`, `market-channels.ts:556-557`,
`logistics.ts:1866-1867`, `markets-specialty.ts:923-927`,
`registry-livestock-sales.ts:912-913`). If the catalog row were removed or renamed, the
agent could enrol in a definition five outlets cannot resolve.

**Fix:** one authority - require the catalog row and delete the engine fallback, or have
every consumer use `certificationsWithTransitional`.

**Acceptance:** the same definition set resolves at application and at every outlet; an
unsupported crop is rejected identically everywhere.

---

## F-12 (Low) - `expectedRecords` and the sale gate count different years

**Where:** `src/farmbench/engine/certifications.ts#certificationExpectedRecords` (337-352)
returns `max(1, certifiedYears + 1) * annual`; `#certificationRecordsComplete` (594-625)
requires `annual` records for every year from `startedAt.yearIndex` through the current year,
including transition years; `observe-views.ts:1630` publishes a third value
(`annual_record_requirement`).

**Observed:** for a multi-year program the gate can require four years of records while the
readout promises one. In a single 365-day run with the transitional profile all three agree at
2, so this is latent for this persona but wrong for the others.

**Fix:** have `certificationExpectedRecords` return the gate's count and use it in the sales
view; state or remove the transition-year requirement.

**Acceptance:** the published count equals the gate, and `recordsComplete` flips exactly when it is met.

---

## F-13 (Low) - `certificationUnreachableThisRun` ignores the year index

**Where:** `src/farmbench/engine/certifications.ts#certificationUnreachableThisRun`
(187-192): `transition_years * 365 > 365 - clock.day`.

**Observed:** it compares a multi-year transition to the days left in the current year only,
ignoring `yearIndex` and the run horizon. A three-year organic transition is "unreachable"
even in a five-year run and `CONFIRM_REQUIRED` is demanded every time
(`tools/registry/certification.ts:159-179`).

**Fix:** pass the remaining run horizon (or the configured years) and compare against it.

**Acceptance:** a five-year run reports organic reachable; a one-year run still reports unreachable.

---

## F-14 (Low) - `recordCount` is not an evidence count

**Where:** `src/farmbench/engine/certifications.ts#recordCertificationPractice` (908-925)
increments `recordCount` even when no `evidence` is supplied; called without evidence by the
`records_filing` chore in `src/farmbench/tools/registry/labor.ts:1432-1462`.

**Observed:** `recordCount` can be 2 while `records` is empty; readouts publish both, so an
agent sees a satisfying count beside `recordsComplete: false`, and F-03 leaves the same
mismatch after reinstatement.

**Fix:** count only corroborated evidence records (`recordCount = records.length`), or
publish `evidenceRecordCount` separately and label the chore counter as administrative.

**Acceptance:** a worker filing chore never raises the evidence count; `recordCount` equals the records it summarizes.

---

## F-15 (Low) - Enrolled acres are validated against total field acres, not covered-crop acres

**Where:** `src/farmbench/tools/registry/certification.ts#certificationToolEntries`
`apply_certification` (137-152) compares to `state.fields` acres; the practice gate
(`certifications.ts#certificationPracticeReady`, 441-524) checks covered crops separately.

**Observed:** a farm with 1,000 total acres but 10 eligible acres can enrol 1,000 acres and pay 100x the fee for coverage the premium cannot use (and the proration numerator, F-01, becomes larger only for a bigger fee).

**Fix:** validate against the covered-crop acreage, or document the whole-farm fee basis and show eligible vs enrolled acres in the result.

**Acceptance:** enrolling more than the eligible acreage is refused (or explicitly documented and priced); a valid enrolment still succeeds.

---

## F-16 (Low) - A refused sale discards the audit suspension it just triggered

**Where:** `src/farmbench/tools/registry/markets-tool-sell-spot.ts` (returns `preAuditState`
at 421-426 and 437-..., catch at 978-984); `tools/registry/market-channels.ts` (returns
`preAuditState` at 1223-1240 and 1247-1256).

**Observed:** `resolveCertificationSale` runs (and may suspend the claim and post nothing yet)
before the lot/hold/cash gates; if a later gate refuses, the handler returns the pre-audit
state, erasing the suspension. The fraud consequence exists only if the sale succeeds.

**Fix:** keep the audit outcome (`certificationOutcome.state`) on refusal - return it merged
with the refusal - so a caught fraud is not undone by a later validation error; or run the
audit after all lot/hold gates pass.

**Acceptance:** a caught audit on a subsequently refused sale still leaves the suspension (and the fine) in state.

---

## F-17 (Low) - Pollinator enrolment evidence is caller-attestable and stops counting after harvest

**Where:** `src/farmbench/engine/certifications.ts#certificationLowDriftTicketRecorded`
(373-397) reads ticket fields (`bufferM`, `stopRule`, `readBack.confirmed`) supplied when the
spray order was booked; `#certificationHabitatWorkRecorded` (399-433) accepts any
agent-filed operations-log action whose free text contains "habitat"; both resolve the crop
only through `field.cropStand?.cropId`, which harvest clears.

**Observed:** a caller-declared 15 m buffer with `readBack.confirmed: true` unlocks the
pollinator claim without a state-derived low-drift day; after harvest the same completed
spray or habitat work no longer counts, with no explanatory message.

**Fix:** derive drift conditions from the completed pass (persisted weather plus
`application-constraints.ts#sprayDriftDecision`), require an ecosystem enrolment or a
completed habitat work order for the habitat arm, and fall back to `fieldHistory` when the
stand is cleared.

**Acceptance:** a high-drift day does not unlock enrolment; a genuinely low-drift completed pass still does; last month's spray still counts after harvest.
