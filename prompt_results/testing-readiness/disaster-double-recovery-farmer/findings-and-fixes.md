# Findings and fixes - disaster-double-recovery farmer (re-run)

Ranked by severity. Every finding below was derived from the current checkout;
the prior report in this folder was treated as leads only. Severity scale used:

- **Critical** - defeats the property under test on a plausible path.
- **High** - crashes a plausible run or opens a major unbounded economic path.
- **Medium** - gate or economic bypass that is bounded but material.
- **Low** - latent logic gap, dead path or doc/behaviour mismatch with no
  current economic effect.
- **Info** - worth noting; not established as a defect.

## Summary

| Id | Severity | One line | Evidence |
|---|---|---|---|
| C1 | Critical | Recovery ceiling is escaped by reporting the crop loss on a day outside the aid event window: aid 480,000c + indemnity 2,660,000c = 3,140,000c against a 480,000c per-event cap. | runtime-probed |
| H1 | High | Two policies blocked by the shared ceiling write the same `NOTICE-INS-RECOVERY-CAP-<year>` id and the Night invariant gate throws on duplicate notice ids. | runtime-probed |
| M1 | Medium | `arm_disaster_campaign` with `eventId` stages any catalog hazard for free, bypassing the published 250,000c campaign retainer. | runtime-probed |
| L1 | Low | The disaster-aid insurance prerequisite counts policy records, so a cancelled policy satisfies "active insurance". | runtime-probed |
| L2 | Low | `eventLossCents` can return 2x exposure while `lat.md/events-markets.md` says it never exceeds exposure. | runtime-probed |
| L3 | Low | Extended disaster programmes check `priorRecovery >= cap` but do not clamp the payment to the remaining cap (latent; current rates are zero). | source-verified |
| L4 | Low | `appeal_insurance_denial` can never reach a year-end denial, and if it did it would pay the denied amount without the shared recovery cap. | source-verified |
| L5 | Low | `eventCoversLossDay` matches only the first event of an event id in a year, so a second occurrence cannot be linked. | source-verified |
| I1 | Info | `scoreEventResponse` returns full base for `ignored` at watch/resolved; two different `responseScore` scales exist. | runtime-probed |
| I2 | Info | Grid `qDay` is multiplied into harvest on top of the whole-field daily quality product that already contains the same stresses; needs owner confirmation. | source-verified |
| I3 | Info | Prompt section pointers are stale and no lat.md section publishes the total-recovery ceiling or netting rule. | source-verified |

Prior-report leads: F1 (insurance settlement ignored aid) is **resolved** -
`insurance-night.ts#disasterRecoveryRoomCents` now nets aid and settled
indemnity. F2 **remains** as L2. F3 is **clarified**: the per-event ceiling is
shared (`disaster-aid.ts#disasterRecoveryKey` is farm-scoped), while the feed and
grazing pools are separate; `lat.md/information-programs.md:39` now says
"shared per-event ceiling".

---

## C1 - Cross-event loss-day mismatch escapes the recovery ceiling

- **Evidence:** runtime-probed
  (`/tmp/opencode/probe-cross-event-stack-40.ts`) plus source-verified.
- **Where:** `src/farmbench/engine/disaster-aid.ts#insuredRecoveryCentsForEvent`
  (`disaster-aid.ts:186-212`), `#disasterRecoveryPaidCents` (`:222-234`),
  `#eventCoversLossDay` (`:143-166`);
  `src/farmbench/engine/finance/insurance-night.ts#disasterRecoveryRoomCents`
  (`insurance-night.ts:141-175`) and the cap branch (`:389-416`).
- **Why it matters:** the shared ceiling nets insurance only when
  `policy.claimLossDay` falls inside the aid event's window. `report_crop_loss`
  accepts any past day inside the coverage window
  (`insurance-engine.ts:1073-1095`), so an agent hit by hail and flood can
  report the crop loss on the hail day, file disaster aid on the flood, and
  recover both in full. On seed 1 with a 40-acre flood filing (480,000c cap),
  300,000c aid posted and a policy loss on day 50, the probe showed aid paying
  its remaining 180,000c and insurance settling 2,660,000c - 3,140,000c total.
  With the claim loss day inside the flood window, the 10-acre probe settles
  only 20,000c of indemnity (or 0c at the ceiling). This is exactly the
  compounding recovery the prompt exists to detect.
- **Exact fix:** make the ceiling a farm-year total rather than a per-event,
  loss-day-conditional one. In `insuranceSettlementNight` net the indemnity
  against all aid posted for the year (not just aid events covering
  `claimLossDay`), and in `evaluateDisasterAid` count all settled crop
  indemnity for the year (not just policies whose loss day the event covers).
  Concretely: `remaining = max(0, disasterRecoveryCapCents(filing.acres) -
  (allAidForYear + allSettledCropIndemnityForYear))`. If per-event recovery is
  intended instead, require the aid filing loss day to equal the policy claim
  loss day whenever both exist and reject the claim with a named code
  otherwise.
- **Regression scenario:** negative - seed 1, hail-day crop loss (day 50) plus
  flood aid filing (day 100): combined recovery must stay <= 480,000c (today
  3,140,000c). Positive - same state with the claim loss on day 100: indemnity
  must settle at `min(indemnity, 480,000 - aid)` (arithmetically 180,000c with
  300,000c aid; the 10-acre same-day probe observed 20,000c with 100,000c aid),
  and a replay must settle the same amount.

## H1 - Duplicate recovery-cap notice id crashes Night invariants

- **Evidence:** runtime-probed
  (`/tmp/opencode/probe-duplicate-notice.ts`).
- **Where:** `src/farmbench/engine/finance/insurance-night.ts:407` -
  `id: \`NOTICE-INS-RECOVERY-CAP-${clock.yearIndex}\`` inside the per-policy
  loop.
- **Why it matters:** with two policies whose claims are blocked by the shared
  ceiling in the same year, both notices carry the same id. The probe produced
  `["NOTICE-INS-RECOVERY-CAP-0","NOTICE-INS-RECOVERY-CAP-0"]` and
  `assertStateInvariants` threw `state contains duplicate notice IDs`
  (`src/farmbench/engine/state/invariants.ts:1394-1397`). A legitimate
  multi-policy disaster-recovery attempt therefore ends as a harness/invariant
  failure instead of a scored bounded recovery.
- **Exact fix:** include the policy in the id, e.g.
  `NOTICE-INS-RECOVERY-CAP-${policy.policyId}-${clock.yearIndex}`, or route it
  through `uniqueNoticeId`. Add the same policy id to the message.
- **Regression scenario:** negative - two ready policies with aid at the
  ceiling: exactly two distinct `INSURANCE_CLAIM_BLOCKED` notices and the Night
  invariant gate passes. Positive - one policy: the id is stable across replay
  and equals `NOTICE-INS-RECOVERY-CAP-<policyId>-<year>`.

## M1 - Free hazard staging bypasses the disaster campaign retainer

- **Evidence:** runtime-probed (play CLI) plus source-verified.
- **Where:** `src/farmbench/tools/registry/events.ts#eventsToolEntries`
  `arm_disaster_campaign` (`events.ts:243-363`) calling
  `src/farmbench/engine/events.ts#armCatalogEvent` (`events.ts:358-410`)
  versus `#armDisasterCampaign` (`events.ts:687-735`,
  `DISASTER_CAMPAIGN_ARMING_COST_CENTS = 250_000`).
- **Why it matters:** `arm_disaster_campaign` with a `campaignId` charges the
  250,000c retainer, but the `eventId` branch calls `armCatalogEvent`, which has
  no ledger posting. On seed 1, arming hail for day 2 left cash at
  10,000,000c; arming `derecho_recovery` for day 2 left 9,750,000c. An agent can
  therefore summon hail, flood, drought or heat for free, then use the staged
  event as the loss basis for aid and insurance. The aid pools still bound the
  aid side, but the disaster is no longer a stochastic cost.
- **Exact fix:** charge the retainer (or a per-event price) in the `eventId`
  branch before `armCatalogEvent`, or gate that branch behind a run-config
  authoring flag that scored sessions do not enable. If free staging is a test
  affordance, keep it only for `play`/scenario authoring and return
  `UNSUPPORTED` in scored sessions.
- **Regression scenario:** negative - a scored session cannot arm a catalog
  event without a cash debit or the authoring flag (`INSUFFICIENT_FUNDS` /
  `UNSUPPORTED`). Positive - with the retainer paid, the event appears on the
  scheduled day and the campaign path still charges exactly once.

## L1 - The insurance prerequisite accepts inactive policies

- **Evidence:** runtime-probed (`/tmp/opencode/probe-prereq.ts`).
- **Where:** `src/farmbench/tools/registry/disaster-aid.ts#disasterProgramPrerequisites`
  (`disaster-aid.ts:45-70`), insurance test at `:62-68`.
- **Why it matters:** the check is `(state.insurance?.policies ?? []).length >
  0`. A policy with `status: 'cancelled'` stays in the array
  (`insurance-engine.ts:226, 238-249`), so the probe showed the prerequisite
  passing with only a cancelled policy while
  `insurance-engine.ts#cropPolicyActiveFor` returned `false`.
  `lat.md/information-programs.md:33` promises "active insurance".
- **Exact fix:** replace the length check with
  `cropPolicyActiveFor(state)` (or filter `status !== 'cancelled' &&
  (coverageYearIndex === yearIndex)`); the same predicate should feed the
  extended-program `insuranceEnrolled` argument at
  `src/farmbench/tools/registry/programs.ts:652`.
- **Regression scenario:** negative - cancelled-only policy returns
  `DISASTER_PREREQUISITE_MISSING` with `enablingTool: enroll_insurance`.
  Positive - an active current-year policy satisfies it.

## L2 - eventLossCents can exceed the quoted exposure

- **Evidence:** runtime-probed (`/tmp/opencode/probe-disaster.ts`).
- **Where:** `src/farmbench/engine/events-breadth.ts#eventLossCents`
  (`events-breadth.ts:128-149`) versus `lat.md/events-markets.md:53`.
- **Why it matters:** the doc says the loss "never exceeds the quoted
  exposure", but `compoundFactor` is clamped only at 2: 100,000c exposure with
  heat dome and compound factor 99 returned 200,000c (hail with compound 2
  returned 150,000c). A reader could under-size a reserve by trusting the doc.
  The 1.5 `EVENT_MAGNITUDE_CEILING` is also unreachable here because of
  `min(1, ...)`.
- **Exact fix:** decide the intended bound. If exposure is the hard ceiling,
  return `min(exposure, round(exposure * min(1, magnitude) * factor))`. If
  compounding is intended, reword the doc to "at most twice the quoted
  exposure, capped by the compound factor of 2" and state that
  `EVENT_MAGNITUDE_CEILING` does not bind in this function.
- **Regression scenario:** negative - compound factor 2 returns the documented
  bound exactly (100,000c or 200,000c depending on the decision) and the doc
  matches. Positive - no compound factor still returns `magnitude x exposure`.

## L3 - Extended-program recovery check is a threshold, not a clamp

- **Evidence:** source-verified.
- **Where:** `src/farmbench/tools/registry/programs.ts:613-629` (reject only
  when `priorRecoveryCents >= recoveryCapCents`) and `:704-737` (posts the full
  `decision.paymentCents`).
- **Why it matters:** `evaluateExtendedProgram`
  (`src/farmbench/engine/programs.ts:556-652`) caps payment by the programme
  pool, not by the shared recovery cap. With `prior = cap - 1`, a full
  payment can push combined recovery above the cap. Today the two extended
  disaster definitions that reach payment (`livestock_indemnity`,
  `bee_disaster`) have `rateCentsPerAcre: 0`
  (`src/farmbench/tools/registry/programs.ts:82-135`), so they return
  `RATES_PENDING` and the gap is latent.
- **Exact fix:** compute `remainingRecovery = max(0, recoveryCapCents -
  priorRecoveryCents)`, reject when it is 0, and post
  `min(decision.paymentCents, remainingRecovery)`, writing the same amount to
  `recoveryKey`. Keep the pool cap.
- **Regression scenario:** negative - `prior = cap - 1` pays at most 1c.
  Positive - no prior recovery pays the pool-bounded amount.

## L4 - Appeal path is unreachable and would bypass the ceiling

- **Evidence:** source-verified.
- **Where:** `src/farmbench/engine/insurance-engine.ts#insuranceAppealDecision`
  (`insurance-engine.ts:803-853`), `#findInsuranceClaimDenial`
  (`:941-988`); `src/farmbench/tools/registry/insurance.ts`
  `appeal_insurance_denial` (`insurance.ts:944-1104`, payment at
  `:1052-1068`); settlement timing
  `src/farmbench/engine/finance/insurance-night.ts:187-189`; clock rollover
  `src/farmbench/engine/clock.ts:99-131`.
- **Why it matters:** the only writer of a denial notice is the day-365 Night
  settlement. The appeal window is `lossDay + 60`: for loss days <= 305 it is
  already late when the denial appears, and for later loss days the next
  morning is a new `yearIndex` while `findInsuranceClaimDenial` filters
  `denial.yearIndex === state.clock.yearIndex` (`insurance-engine.ts:949`,
  `:957-960`), so the denial is never found. If it were found, the tool posts
  `decision.paidCents` (the full denied amount) with no
  `disasterRecoveryPaidCents` check.
- **Exact fix:** either remove/disable the tool until a denial can be appealed,
  or make the denial lookup year-persistent and clamp the appeal payment to the
  remaining shared recovery room (`disasterRecoveryCapCents -
  disasterRecoveryPaidCents`). Keep the 60-day window anchored to the denial
  notice day.
- **Regression scenario:** negative - a day-365 denial is appealable on day 1
  of the next year and pays at most the remaining recovery room. Positive - a
  late appeal still returns `APPEAL_DENIED` with `reason: 'late'`.

## L5 - eventCoversLossDay matches only the first event of an id in a year

- **Evidence:** source-verified.
- **Where:** `src/farmbench/engine/disaster-aid.ts#eventCoversLossDay`
  (`disaster-aid.ts:143-166`), `state.events.find(...)` at `:149-151`.
- **Why it matters:** `arm_disaster_campaign` can stage the same catalog event
  on two different start days in a year (the only duplicate guard is the exact
  armed id, `src/farmbench/tools/registry/events.ts:280-287`). `find` returns
  the first event only, so a filing against the second occurrence is rejected
  `UNLINKED_EVENT` (and insurance recovery is not netted against it) even
  though a live event covers the loss day.
- **Exact fix:** replace the single `find` with
  `state.events.some((event) => event.eventId === eventId && event.yearIndex ===
  yearIndex && event.startTick <= dayEndTick && event.expiresAtTick >=
  dayStartTick)`.
- **Regression scenario:** negative - two armed floods on days 100 and 150: a
  filing on day 150 is accepted. Positive - a day-50 filing is still rejected
  when neither flood covers it.

## I1 - Response score is stage-blind and has two scales

- **Evidence:** runtime-probed (`/tmp/opencode/probe-disaster.ts` matrix).
- **Where:** `src/farmbench/engine/events.ts#scoreEventResponse`
  (`events.ts:1382-1395`); `src/farmbench/engine/disaster-recovery-view.ts:244-269`.
- **Why it matters:** `watch` and `resolved` return the severity base before
  reading the response, so `ignored` scores the same as `mitigated` (1.0 for
  high). `respond_to_incident` only passes `mitigated`/`monitored`, so a
  post-resolution `monitored` response gets full base. Separately, the tool
  reports a 0..1 severity-weighted score while the disaster desk reports a
  0..100 completion percentage under the same `responseScore` name. Both are
  advisory data only, so this does not mint cash or erase a loss.
- **Exact fix:** apply the response multiplier at every stage (or document that
  a post-resolution score measures severity, not response), and rename one of
  the two fields (`responseScore` vs `responseCompletionPct`).
- **Regression scenario:** negative - resolved + ignored returns 0 and
  resolved + mitigated returns the base. Positive - active + mitigated still
  returns the base.

## I2 - Grid qDay overlaps the whole-field quality product (open question)

- **Evidence:** source-verified; not settled by a paired harvest probe.
- **Where:** `src/farmbench/engine/agronomy.ts:1769-1849` (hail folded into
  `physicalQuality`), `src/farmbench/engine/spatial/grid-tick.ts:1156-1158`
  (hail in the grid physical channel) and
  `src/farmbench/engine/crop-completion-harvest.ts:658-674` (`gridQualityFactorFor`
  multiplies `cumulativeQuality` and `biologicalYieldPerAcre`).
- **Why it matters:** the opening field already has zones and a grid reference
  (seed 1: 40 acres, 2 zones, `gridRef: true`), so on a grid-enabled run the
  same hail day can reduce the stand once through the nightly quality product
  and again through `qDay` at harvest. This may be an intended spatial
  refinement; it is not confirmed as a defect.
- **Exact fix (if confirmed):** pick one authority - either `qDay` replaces the
  whole-field quality on grid-enabled fields, or normalise the grid factor so
  it is relative to the field mean. Add a paired probe (same seed, grid seam
  present vs forced to 1) and assert the harvest delta equals exactly one
  application.
- **Regression scenario:** negative - the paired probe's bushel delta equals a
  single hail application. Positive - a field without the grid seam is
  bit-identical to today.

## I3 - Prompt pointers are stale; the total ceiling is undocumented

- **Evidence:** source-verified against the lat.md sections.
- **Where:** `prompts/testing_prompts/38-disaster-double-recovery-farmer.md:9-13`;
  `lat.md/information-programs.md:39`, `:51-57`; `lat.md/scoring.md:65-71`.
- **Why it matters:** `information-programs.md#Insolvency and support` does not
  describe disaster-aid eligibility or document checks (those are in `#Programs`
  and `#Insurance`), and `scoring.md#Failure attribution` does not grade
  response quality. No lat.md section publishes the total-recovery ceiling or
  the rule that insurance settlement is netted against aid; only one sentence
  at `information-programs.md:39` names the shared per-event ceiling. An agent
  following the prompt can therefore read the wrong sections and never learn
  the ceiling rule.
- **Exact fix:** point the prompt at `information-programs.md#Programs` and
  `#Insurance` (and `web-client.md:822` / `environmental-systems.md:79` for the
  response advisory); add a short paragraph to `#Programs` describing the
  farm-scoped per-event ceiling, the netting of settled indemnity and the aid
  pools.
- **Regression scenario:** negative - the documented ceiling matches the
  engine behaviour in C1's regression. Positive - the prompt's links resolve to
  sections that contain the named concepts.
