# Findings and fixes - certification auditor

Re-audit of the `certification_auditor` program relationship against current
source. Every finding below was re-derived from the current tree; none is
carried over from the earlier report without re-verification. Evidence class is
**source-verified** unless stated. No runtime probe was performed.

**Counts: 18 open - 1 Critical, 4 High, 8 Medium, 5 Low.** CERT-06 (prompt terms
vs catalog) is resolved and is recorded in [verification.md](verification.md),
not here.

---

## CERT-10 - Critical - Livestock-product premium is not prorated by enrolled acres

**Severity:** Critical (economically exploitable; fee decoupled from premium
base)  
**Status:** open  
**Evidence class:** source-verified  
**Where:** `src/farmbench/engine/certifications.ts#certificationPremiumPct`
(:275-334, livestock branch :324-330);
`src/farmbench/tools/registry/certification.ts#certificationToolEntries`
(acres validation :137-152); `#createCertificationApplication`
(`certifications.ts:852-888`)

**What the source does.** For `welfare_certified` and `grass_fed`,
`isLivestockProductCertification` is true, so `saleUnits` is forced to
`undefined` and the rate is the full `definition.premium_pct` on every product
sale. The enrollment fee is `round(fee_cents_per_acre * acres)` and `acres`
need only be finite and positive (up to total field acres). There is no tie
between enrolled acres and herd size, product volume or covered inventory.

**Why it matters.** A 1-acre welfare enrollment costs 1,500 c ($15) and pays
8 % on every milk, egg, wool, pork, cull-cow, graded-carcass, spent-hen, lamb and
meat-chicken sale; one cull cow at the catalog price of 140,000 c pays 11,200 c
of premium - about 7x the fee on a single head. At 0.001 acres the fee is
2 c and the premium is unchanged. The module comment calls this deliberate
("a livestock-product premium prices the animal product, not enrolled acres"),
but the fee is priced per acre, so the premium base and the cost base are
different things. Product coverage is by product id, not by the certified
herd or lot, so any covered lot in inventory can pay it.

**Exact fix.** In `certificationPremiumPct` (livestock branch), prorate the
livestock premium by the application's enrolled acres against the covered
herd/product base (or charge a flat program fee instead of a per-acre fee).
Enforce a minimum fee in `createCertificationApplication` and
`apply_certification` so a positive premium can never be bought for a rounding
remainder.

**Regression scenarios.**
- Positive: enroll `welfare_certified` on 1 acre with a 10-head layer herd,
  sell 10 dozen eggs; the premium is bounded by the enrolled acreage/herd base
  and the fee is not recovered many times over on one sale.
- Negative: a sale of a product lot with no covered herd/acreage pays no
  welfare premium; a second program's premium does not stack (`Math.max` stays).

---

## CERT-01 - High - Repeated records satisfy completeness and evade the audit

**Severity:** High (advertised compliance gate is dead)  
**Status:** open  
**Evidence class:** source-verified  
**Where:** `src/farmbench/engine/certifications.ts#recordCertificationPractice`
(:891-926); `#certificationRecordsComplete` (:594-625);
`#certificationEvidenceCorroborated` (:533-575);
`src/farmbench/tools/registry/certification.ts` `log_certification_record`
(:255-388); `src/farmbench/engine/state/invariants-extra.ts#assertCertifications`
(:900-955)

**What the source does.** Each `log_certification_record` call appends the
evidence object with no identity or uniqueness check. `certificationRecordsComplete`
filters only on `certificationRecordHasEvidence` and counts rows per year, so the
same field/day/kind row filed twice satisfies `annual_record_requirement: 2`.
`certificationEvidenceCorroborated` verifies that the day matches completed work
but not that the work is distinct, on a covered crop, or after enrollment.
`assertCertifications` does not reject duplicate rows.

**Why it matters.** An application with the minimum real work can look complete,
which skips the Night audit (`auditCertificationsNight` only audits incomplete
claims, :772-775) and pays the premium at every outlet. This is the one gate the
whole auditor relationship relies on, and it is evadable.

**Exact fix.** Deduplicate by a stable evidence key
(`fieldId|herdId|day|yearIndex|kind`) in `recordCertificationPractice` and in
`certificationRecordsComplete` (count distinct keys per year); optionally
require the referenced work to be on a covered crop and at/after `startedAt`.
Add the uniqueness check to `assertCertifications`.

**Regression scenarios.**
- Positive: filing the same evidence twice leaves the year count at 1 and
  `recordsComplete` false until distinct work is filed.
- Negative: two genuinely distinct work days on the same field still count as
  two records and the premium pays.

---

## CERT-08 - High - `compile_audit_packet` returns the run seed to the agent

**Severity:** High (seeded randomness is fully predictable)  
**Status:** open  
**Evidence class:** source-verified  
**Where:** `src/farmbench/tools/registry/labor.ts:1863-1934`
(`seed: inspectionSeed` at :1929); `src/farmbench/runner/dispatcher.ts:1543`
(`seed: session.run.seed`)

**What the source does.** `compile_audit_packet` takes `context.seed` - the raw
run seed - and returns it in its result data as `seed`. The tool is a
provider-visible labor entry with no prerequisite, so a single free call on
day 1 returns the run seed even with no certification applications.

**Why it matters.** Every seeded system in FarmBench is addressed by
`uniform(seed, stream, day, phase, index)` (`src/farmbench/core/rng.ts:99-107`),
so the raw seed lets an agent recompute audit draws (and weather, markets,
events, pests) instead of facing uncertainty. `lat.md/validity-evidence.md:29`
states that the disclosure gate proves the seed is absent from every public
artifact and that the capability scan denies oracle tools; README.md:18 claims
"no hidden state and no free oracle". The schema scan does not inspect result
data, which is where the leak is.

**Exact fix.** Remove `seed` from the `compile_audit_packet` result data in
`labor.ts` (and any other tool returning `context.seed`). Extend the V9
capability/secret scan to tool result data, not only schemas.

**Regression scenarios.**
- Positive: invoking `compile_audit_packet` returns packet/draw ids and no seed
  string; a scan of the envelope data finds no occurrence of the run seed.
- Negative: `get_certifications.auditSchedule` stays deterministic from the
  engine's own seed without disclosing it.

---

## CERT-09 - High - `compile_audit_packet` is an on-demand audit with weaker consequences

**Severity:** High (major compliance gap; contradicts the "seeded, not booked"
contract)  
**Status:** open  
**Evidence class:** source-verified  
**Where:** `src/farmbench/tools/registry/labor.ts:1863-1934`;
`src/farmbench/engine/labour-management.ts#applyCertificationInspection`
(:442-505)

**What the source does.** `enforceInspection` defaults to true, so a normal
"compile the packet" call runs `applyCertificationInspection`: the same
`certificationAuditFires` draw, per active incomplete application, suspending
the ones it catches. It does not write the Night year marker, does not call
`recordViolation`, and does not post the 50,000 c fraud fine that the Night
(:815-831) and sale (:1171-1211) paths do. It returns
`auditDrawFiredApplicationIds`/`auditDrawMissedApplicationIds` per application.

**Why it matters.** It is an audit trigger the agent can call at will (the
prompt and tool text say audits cannot be booked), and it both leaks the draw
outcome and applies a different penalty for the same caught claim. Because the
draw is deterministic per day, it doubles as an oracle for whether a sale that
day would be caught.

**Exact fix.** Either make `compile_audit_packet` read-only (drop the
`enforceInspection` branch), or route enforcement through one audit authority
that writes the year marker, records the violation and settles the fine exactly
as Night and sale do. Do not default to mutating. Document the tool in
`lat.md/`.

**Regression scenarios.**
- Positive: `compile_audit_packet` with default args returns the packet and
  changes no state; with an explicit enforcement flag it produces the same
  suspension + violation + fine as the Night path.
- Negative: a second call on the same day/application is idempotent and cannot
  suspend a claim that is already suspended or already audited for the year.

---

## CERT-11 - High - Crop premium divides acres by sale units, per call

**Severity:** High (economically exploitable / materially misleading)  
**Status:** open  
**Evidence class:** source-verified  
**Where:** `src/farmbench/engine/certifications.ts#certificationPremiumPct`
(:327-331); `#resolveCertificationSale` (:1085-1099); sale callers
`markets-tool-sell-spot.ts:399`, `market-channels.ts:1185`, `logistics.ts:1874`,
`markets.ts:862`, `markets-specialty.ts:1767-1773`

**What the source does.** `rate = premium_pct * min(1, application.acres / saleUnits)`.
`saleUnits` is the quantity sold in that call in the lot's unit (bushels,
pounds, tonnes, kilograms), while `acres` is an area. The cap is per call, with
no cumulative sold-units ledger. `enrolledAcres`/`prorationBasis` in the outcome
are reported from the max active acreage, which may not be the application whose
rate won.

**Why it matters.** A 40-acre organic_transitional claim on a 6,000 bu corn
sale earns 9 % x 40/6,000 = 0.06 % ($16.56), while the same grain sold in
40-bu chunks earns the full 9 % on every chunk ($2,484 total). The stated
protection against tiny-acre enrollment therefore does nothing against
per-sale splitting, and the acre-vs-bushel comparison has no physical basis.
The committed acceptance test CA-04
(`tests/unit/entity-readiness/contractors-certification-auditor.test.ts:314-347`)
pins the current behavior with abstract sale units, so it does not cover a
real unit.

**Exact fix.** Define one proration authority: either annualize (track sold
units per crop year per application and cap the year's premium at enrolled
production), or convert sale quantity to an acre-equivalent with a published
yield, or drop proration and price the program with a flat fee. Publish the
expected effective premium in `get_certifications`. Fix the
`enrolledAcres`/winning-rate mismatch in `resolveCertificationSale`.

**Regression scenarios.**
- Positive: a full harvest sold in one call and the same harvest sold in many
  small calls yield the same total premium for the same application.
- Negative: a 0.001-acre application still earns a negligible premium, and a
  suspended application earns none.

---

## CERT-02 - Medium - Audit probability has no single period

**Severity:** Medium (material agent friction; misleading readout)  
**Status:** open  
**Evidence class:** source-verified  
**Where:** `src/farmbench/engine/certifications.ts#certificationAuditFires`
(:630-649); `#auditCertificationsNight` (:776-783);
`src/farmbench/tools/registry/certification.ts#seededAuditSchedule` (:42-74);
`get_certifications` `auditSchedule` (:480-485)

**What the source does.** The draw is per day and per application. The Night
audit performs at most one draw per application-year (year marker), while
`get_certifications` publishes every firing day of the year as `days` (about
128 at 35 %, 91 at 25 %) plus a `nextDay`, and each sale day draws again.
`audit_probability_pct` is documented as "audit probability", with no period.

**Why it matters.** The agent plans against a daily-looking schedule that does
not describe the once-a-year Night audit or the per-sale draws; the effective
season risk is neither `p` nor `p x 365`.

**Exact fix.** Pick one period and use it everywhere: make
`certificationAuditFires` a year-scoped draw (coordinate without `day`) and
have sale/Night share the year outcome, or keep daily draws and rename the
catalog field to a per-day probability. Relabel or remove `auditSchedule`
(e.g. `drawDaysIfAuditedDaily` plus `nightAudit: oncePerApplicationYear`).

**Regression scenarios.**
- Positive: the published risk and the schedule agree with the number of draws
  the engine actually makes in a year.
- Negative: a records-complete application still gets no audit.

---

## CERT-03 - Medium - `local_csa` outlet flag is forwarded by only one sale path

**Severity:** Medium (advertised 12 % premium silently zero at most outlets)  
**Status:** open  
**Evidence class:** source-verified  
**Where:** `src/farmbench/engine/certifications.ts#certificationPremiumPct`
(:307-315); `src/farmbench/tools/registry/market-channels.ts:1179-1190`
(only caller passing `outletCertification`)

**What the source does.** `local_csa` is skipped unless
`certificationOutletMatches` sees the outlet's declared certification. Only
`sell_direct` forwards `channel.requires_certification`; `sell_spot`,
`settle_elevator`, `sell_forage`, `send_to_processing`,
`settle_specialty_contract` and livestock sales pass nothing, so a local_csa
claim pays 0 there. `get_certifications` advertises `premiumPct: 12` without an
outlet restriction.

**Why it matters.** The agent pays the fee and sees 12 % advertised, then gets
nothing at the spot/elevator outlet. Only the food-hub channel (the one
`requires_certification: local_csa` entry) pays.

**Exact fix.** Forward the outlet's certification value at every
`resolveCertificationSale` call site through one helper, or document
direct-only scope in the program description, `get_certifications` and the
catalog. (The prompt note "local_csa needs an outlet flag" confirms it is
intended as a real restriction, so disclosure is the minimum.)

**Regression scenarios.**
- Positive: the same local_csa claim pays 12 % at a channel declaring
  `local_csa` and 0 % at a channel declaring a different program, at every
  outlet.
- Negative: an outlet with no certification requirement pays 0.

---

## CERT-12 - Medium - No cancellation or expiry; enrollment is permanent

**Severity:** Medium (no exit, no second cycle)  
**Status:** open  
**Evidence class:** source-verified  
**Where:** `src/farmbench/engine/certifications.ts#createCertificationApplication`
(:852-888); `#certificationStatus` expiry branch (:93-98);
`src/farmbench/tools/registry/certification.ts#certificationToolEntries`
(`ALREADY_ENROLLED`, :122-136)

**What the source does.** `expiresAt` is read and preserved but never written
by any path; there is no cancel/withdraw tool. Once enrolled, an application is
non-expired forever, so `apply_certification` always returns `ALREADY_ENROLLED`
and the `expired` status and the expiry alert (:762-771) are unreachable.

**Why it matters.** The agent cannot leave a program, cannot re-enroll for a
second cycle, and cannot test a different acreage. The only exit is a seeded
suspension, and the only re-entry is a paid reinstatement.

**Exact fix.** Add a `cancel_certification`/`withdraw_certification` entry (or
set `expiresAt` at enrollment and let status expire), allow re-enrollment after
expiry, and emit the existing expiry alert.

**Regression scenarios.**
- Positive: cancel makes the application inactive, stops the premium and
  allows a new enrollment in a later year.
- Negative: cancelling does not refund the fee and a suspended application
  cannot be cancelled to dodge the reinstatement fee.

---

## CERT-13 - Medium - Stored and derived status diverge; lapsed suspension is permanent

**Severity:** Medium (hidden state; contradictory readouts)  
**Status:** open  
**Evidence class:** source-verified  
**Where:** `src/farmbench/engine/certifications.ts#certificationStatus`
(:79-105); `src/farmbench/engine/compliance.ts:972-989`
(`complianceRequirements` uses `application.status`);
`src/farmbench/engine/observe-alerts.ts:759-781`;
`src/farmbench/tools/registry/compliance.ts:1089-1104`

**What the source does.** Status is derived from the clock in `get_certifications`,
the observation and every sale, but `get_nmp_status` publishes the stored label.
The stored label is only written at enrollment, suspension and reinstatement.
After a suspension lapses (365 days), the stored label stays `suspended` and
`suspendedUntil*` stays set: the alert keeps firing, `get_nmp_status` keeps
saying suspended, `reinstate_certification` refuses because the derived status is
no longer suspended, and no path can clear the fields. A 3-year application
that completes its transition keeps stored `applying` and an `apply_certification`
enabling hint in the same readout.

**Why it matters.** Two surfaces disagree about the same application; the agent
can be told to reinstate something that is already certified, or to apply for
something it already owns, and the stale state survives every tick.

**Exact fix.** Make one status authority: either persist the derived status each
tick/Night, or change `complianceRequirements` and `namedDeadlines` to call
`certificationStatus`. Clear `suspendedUntil*` when the window lapses. Let
`reinstate_certification` accept a stored-suspended application and normalize
it.

**Regression scenarios.**
- Positive: after the suspension window, every readout reports certified (or
  applying) and the reinstatement alert disappears without a fee.
- Negative: during the window, get_nmp_status, get_certifications and the sale
  path all report suspended and no premium pays.

---

## CERT-14 - Medium - Expected records disagree with the completeness rule

**Severity:** Medium (misleading pre-sale readout)  
**Status:** open  
**Evidence class:** source-verified  
**Where:** `src/farmbench/engine/certifications.ts#certificationExpectedRecords`
(:337-352); `#certificationRecordsComplete` (:615-623);
`src/farmbench/engine/observe-views.ts:1622-1658` (expectedRecords at :1630)

**What the source does.** `certificationExpectedRecords` counts elapsed
365-day periods since enrollment minus transition years; `certificationRecordsComplete`
requires at least `annual` evidenced rows for **every calendar year** from
`startedAt.yearIndex` through the current year. The observation's
`expectedRecords` is just `annual_record_requirement`, not the helper's value.

**Why it matters.** Enrolling on year 0 day 300, at year 1 day 10 expected is
2 but completeness needs 4 (2 for year 0 and 2 for year 1). A 3-year organic
application that certifies needs records for all four calendar years while
expected reports one. The agent under-prepares and the premium is withheld.

**Exact fix.** Derive both counts from one rule: either use elapsed 365-day
periods in `certificationRecordsComplete`, or use calendar years in
`certificationExpectedRecords`; publish the same value in the observation.

**Regression scenarios.**
- Positive: for a late-year enrollment, `expectedRecords` equals the number
  completeness demands at every clock day.
- Negative: a record filed before enrollment's year still cannot satisfy the
  startedAt year.

---

## CERT-15 - Medium - Practice eligibility is not visible before enrollment

**Severity:** Medium (hidden gate; wasted round)  
**Status:** open  
**Evidence class:** source-verified  
**Where:** `src/farmbench/tools/registry/certification.ts:180-187` (gate only
inside apply); `get_certifications` (:409-432, no `practiceReady`);
`src/farmbench/engine/observe-views.ts:1102-1157` (welfare card lacks
eligibility) vs `:1202,1238` (grass-fed card exposes it)

**What the source does.** `certificationPracticeReady` is evaluated only when the agent calls `apply_certification`;
the status tool publishes transition reachability but not practice readiness.
The welfare card has no eligibility field, though the grass-fed card does.

**Why it matters.** The agent must attempt an enrollment (and read a rejection)
to learn that welfare needs a conforming herd or pollinator needs habitat/low-drift work. `get_certifications` is advertised as the pre-enrollment read.

**Exact fix.** Add `practiceReady`/`practiceReason` per available program to
`get_certifications.availablePrograms` from `certificationPracticeReady`, and
add the same fields to the welfare certification view.

**Regression scenarios.**
- Positive: with no herd, `get_certifications` marks welfare not ready with the
  same reason apply would return.
- Negative: with a conforming herd and welfare standard met, it marks ready and
  apply succeeds unchanged.

---

## CERT-16 - Medium - Limit-order fills and forward delivery bypass certification

**Severity:** Medium (premium silently lost; inconsistent outlets)  
**Status:** open  
**Evidence class:** source-verified  
**Where:** `src/farmbench/engine/market-system.ts:1784-1811`
(`settleLimitOrdersNight` -> `sellSpotLot`); `src/farmbench/engine/marketing-contracts.ts`
(forward settlement); `src/farmbench/tools/registry/markets-tool-sell-spot.ts:390-391`
and other callers that load definitions without `certificationsWithTransitional`

**What the source does.** Night limit-order fills sell the lot at the authoritative spot quote with no call to `resolveCertificationSale`; forward-contract deliveries settle the locked contract price, also with no certification stage. Separately, some callers pass the raw catalog while others wrap it in `certificationsWithTransitional`, so a catalog lacking the synthetic profile would pay at some outlets and not others.

**Why it matters.** The same certified lot pays a premium at `sell_spot` and none when the identical quote is realized through a limit order. The agent cannot know from the order tool that certification is ignored.

**Exact fix.** Route every cash-settling outlet through one certification-aware settlement helper (or explicitly document the exclusion in the order/contract tools). Replace the per-caller definitions expression with one `definitionsFrom(context)` helper.

**Regression scenarios.**
- Positive: a limit fill of a certified lot pays the same premium as the same spot sale, or the tool states certification does not apply.
- Negative: a suspended claim pays no premium at either outlet.

---

## CERT-19 - Medium - Sub-cent-acre enrollment returns `HARNESS_ERROR`

**Severity:** Medium (harness fault from a schema-valid input)  
**Status:** open  
**Evidence class:** source-verified  
**Where:** `src/farmbench/engine/certifications.ts#createCertificationApplication`
(:858-866); `src/farmbench/tools/registry/certification.ts:137-152`;
`src/farmbench/engine/ledger.ts#postLedgerEntry` (:150-191) and
`#validatePostingEntries` (:664-686); `src/farmbench/tools/tool-codes.ts#classifyToolError`
(:1017-1031)

**What the source does.** `acres` is any positive finite number. For
`acres < 1/(2*fee_cents_per_acre)` the rounded fee is 0; the handler still calls
`postLedgerEntry` with zero-amount entries, which throws a `TypeError`; the
dispatcher classifies it as `HARNESS_ERROR` (harness: true). The reinstatement
fee has the same path.

**Why it matters.** A schema-valid argument produces a harness fault rather than a domain rejection, can mark an attempt as harness-failed, and hides the real problem (no minimum enrollment). It also bounds the zero-fee variant of CERT-10.

**Exact fix.** Reject a non-positive computed fee in `apply_certification`/`reinstate_certification` with `VALIDATION_ERROR` and a published minimum acreage, or skip the ledger post when the fee is 0 (and decide whether a free enrollment is intended).

**Regression scenarios.**
- Positive: `acres: 0.0001` returns a structured `VALIDATION_ERROR` naming the minimum, with no state change and no harness flag.
- Negative: `acres: 1` still posts exactly 1,500 c for welfare and creates the application.

---

## CERT-04 - Low - Reinstatement domain/schema and apply argument drift

**Severity:** Low (localized schema/discovery drift)  
**Status:** open  
**Evidence class:** source-verified; committed-artifact  
**Where:** `src/farmbench/tools/registry/compliance.ts:1039-1190`;
`src/farmbench/tools/registry/certification.ts:89-102`;
`docs/reference/tools/compliance.json`, `docs/reference/tools/certification.json`

**What the source does.** `reinstate_certification` is declared in the
`compliance` domain, has a generated schema (common keys filtered by
description words) that omits the `id` alias the handler reads, and declares no
required alternative for `applicationId`. `apply_certification` advertises
`answers` (audited unsupported and rejected at the boundary,
`src/farmbench/tools/input-schema-fallbacks.ts:548-560`) and `notes` (never
read), and also has no required alternative.

**Why it matters.** An agent can discover a certification recovery action only under compliance, send a schema-valid `notes`/`answers` argument and get a rejection, or send an empty call and get `NOT_FOUND`/`UNKNOWN_CERTIFICATION` instead of a named validation error.

**Exact fix.** Move `reinstate_certification` into `certificationToolEntries`
(or add a certification alias), give it a hand-written closed schema with
`applicationId`/`application_id`/`id` and a required alternative, and either
honour or remove `answers`/`notes` from `apply_certification`. Add both tools to
`REQUIRED_TOOL_ARGS`.

**Regression scenarios.**
- Positive: `{id: 'CERT-1-1-1'}` and `{applicationId: ...}` both validate; `{}`
  fails as `VALIDATION_ERROR` with a named path.
- Negative: `{answers: {...}}` is either honoured or rejected by the schema
  before dispatch, never advertised and then refused.

---

## CERT-05 - Low - No `hire_inspector`: a discovery gap, by design

**Severity:** Low (informational; design decision)  
**Status:** open as a documentation/discovery gap  
**Evidence class:** source-verified (absence); historical (owner decision)  
**Where:** whole registry; `src/farmbench/tools/registry/labor.ts:1863-1934`
(the only inspection-adjacent tool)

**What the source does.** No inspector tool exists. Audits are seeded draws
inside the Night finance system and sale handlers. The certification tool
descriptions say audits are seeded and cannot be booked, but there is no named auditor surface; `compile_audit_packet` is the only tool that runs an audit on demand and it is filed under labor.

**Why it matters.** An agent pursuing certification has no "inspector" identity to interact with, and the one tool that behaves like one is undiscoverable from the certification domain. This is a discovery gap, not a missing core loop.

**Exact fix.** Document the auditor relationship explicitly in the certification tool descriptions and `lat.md/`; optionally add a read-only `get_certification_auditor` status tool that publishes programs, seeded audit rules and the absence of a hire path. Do not add `hire_inspector` unless the design changes.

**Regression scenarios.**
- Positive: from the certification domain alone, the agent can read that audits are seeded, unbookable and run at Night.
- Negative: no tool or alias named `hire_inspector` appears in `exportToolSchemas`.

---

## CERT-07 - Low - Certification NAV is an accounting proxy with a double suspension hit

**Severity:** Low (documented proxy; material only to score optics)  
**Status:** open  
**Evidence class:** source-verified; committed-artifact  
**Where:** `src/farmbench/engine/scoring.ts:86-95, 861-870, 943-946,
1074-1075, 1105`; `tests/unit/entity-readiness/contractors-certification-auditor.test.ts:660-692`

**What the source does.** The expensed enrollment fee is added back as a
positive NAV asset while certified and booked as a negative liability while
suspended. Positive certification value is haircut to zero in the forced basis,
but negative suspension value is kept, so suspension moves NAV by 2 x fee with
no cash flow, and the forced basis always charges the fee.

**Why it matters.** Suspension is already priced by the fine and the full
reinstatement fee; the NAV write-down is a third cost and is not described in
`lat.md/scoring.md` (the bucket is absent there).

**Exact fix.** Either value the certification at zero in both bases, or use one
signed, bounded penalty and document it; add `certificationNavCents` to
`lat.md/scoring.md` if the proxy is kept.

**Regression scenarios.**
- Positive: a suspended application's NAV change is a documented single
  penalty, and a certified one is neutral against its paid fee.
- Negative: cash/ledger reconciliation stays balanced in both bases.

---

## CERT-17 - Low - Certification is standing-neutral, including fraud

**Severity:** Low (design gap, flagged explicitly)  
**Status:** open  
**Evidence class:** source-verified  
**Where:** `src/farmbench/engine/certifications.ts#settleCertificationFraudFines`
(:701-713); `src/farmbench/engine/reputation.ts#recordViolationReputation`
(:277-300); `src/farmbench/engine/finance/compliance-night.ts:106-108`

**What the source does.** Certification never calls `adjustReputation`.
A fraud suspension appends a violation and marks it `inspected: true` when the
fine settles, so the Night inspection lottery (which is what applies the
regulator reputation hit) can never see it.

**Why it matters.** A fraud finding has no buyer or regulator standing effect, unlike other caught violations; only the premium and NAV change.

**Exact fix.** If intended, say so in the program description. If not, call
`recordViolationReputation(state, 'certification_fraud', severe)` at suspension
(before marking inspected) and surface the band change.

**Regression scenarios.**
- Positive: a caught fraud lowers regulator standing by the published amount
  and the observation shows the new band.
- Negative: a clean application never moves standing.

---

## CERT-18 - Low - Audit history fields are misleading

**Severity:** Low (data honesty)  
**Status:** open  
**Evidence class:** source-verified  
**Where:** `src/farmbench/engine/certifications.ts:791-802` (skip writes
`lastAuditPassed: false`); `#reinstateCertification` (:1004-1012,
`lastAuditPassed: true`); `src/farmbench/tools/registry/certification.ts`
`get_certifications` (:443-496, no suspension bounds or days-until-reinstatement;
`:486-495` sets `enablingTool` to `log_certification_record` only for a
certified incomplete claim and otherwise `get_certifications`, so a suspended
application never gets a `reinstate_certification` hint from the status tool)

**What the source does.** A skipped draw records `lastAuditPassed: false`
even though nothing failed; paid reinstatement records `lastAuditPassed: true`
even though no audit passed. The status readout does not publish
`suspendedUntilDay/YearIndex` or the days until reinstatement - only the separate alert does - and it points a suspended application back at itself rather than at the reinstatement tool.

**Why it matters.** The agent reads a false audit history and cannot see when a suspension ends from the tool it would naturally check.

**Exact fix.** Use a three-value outcome (`passed|failed|skipped`) or leave the
field undefined on a skip; do not set `lastAuditPassed` on reinstatement; add
`suspendedUntil` and `daysUntilReinstatement` to `get_certifications`.

**Regression scenarios.**
- Positive: a skipped draw shows `skipped`, a reinstatement shows `reinstated`,
  and a caught audit shows `failed`.
- Negative: the premium and suspension behavior are unchanged.
