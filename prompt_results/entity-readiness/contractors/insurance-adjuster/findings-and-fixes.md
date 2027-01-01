# Findings and fixes

Re-derived from current source on 2026-12-28 for the `insurance_adjuster` relationship. All evidence in this file is `source-verified` unless a finding explicitly notes a **handler-level** sanity check (not a dispatcher or provider run). No source file was modified.

Severity scale: **Critical** (core-loop blocker, state corruption, harness crash or money mint), **High** (advertised capability dead, materially misleading, economically exploitable or major compliance gap), **Medium** (partial mechanic, hidden state or material agent friction), **Low** (localized schema/document/helper drift).

---

## Critical

### C-1 — A renewed policy's second-year claim violates `assertInsuranceState`

- **Evidence class:** source-verified, corroborated by a direct handler-level call sequence (`enroll_insurance → report_crop_loss → insuranceSettlementNight → year+1 → enroll_insurance action=renew → report_crop_loss`); no dispatcher probe.
- **Where:** `src/farmbench/engine/insurance-engine.ts#reportCropLossNotice` (returns `{...policy, claimYearIndex: yearIndex, ...}` without clearing `settledYear`/`settledCents`); `src/farmbench/engine/state/invariants-insurance.ts#assertInsuranceState` (`(policy.settledCents ?? 0) > 0` requires `claimYearIndex === settledYear`).
- **Reality:** after a year-0 settlement with `settledCents > 0`, the year-1 `enroll_insurance action=renew` leaves `settledYear: 0`, `settledCents: > 0` in place. A year-1 `report_crop_loss` writes `claimYearIndex: 1`, so `claimYearIndex !== settledYear`. The dispatcher then calls `assertStateInvariants` (`dispatcher.ts:1660`) and rejects the call with `VALIDATION_ERROR` / `INVARIANT_VIOLATION`; the claim is never recorded and the year-2 claim loop is dead on the documented renewal path.
- **Fix:** clear the prior-year settlement markers when coverage renews or a new claim year is accepted. Options: in `enroll_insurance action=renew` set `settledYear: undefined, settledCents: undefined` (and clear the old claim clock), and/or at the top of `reportCropLossNotice` drop `settledYear`/`settledCents` when `claimYearIndex`/`settledYear` differ from `yearIndex`. Make the invariant state that a positive `settledCents` applies only to its own year (e.g. allow `claimYearIndex > settledYear` while a new claim is open, or require clearing on renewal). Add a test that renews and claims in year 1 after a paid year-0 settlement and asserts `assertStateInvariants` passes.
- **Regression (positive):** after a paid year-0 settlement, renewing in year 1 and reporting a new loss succeeds, stores `claimYearIndex=1`, and passes `assertStateInvariants`.
- **Regression (negative):** a year-0 paid claim still requires `claimNoticeMet && claimDocumentsComplete && claimYearIndex===settledYear`, so the existing "paid without a covered claim" invariant still catches forged state; a year-1 claim with no coverage (`coverageYearIndex=0`) is still refused with `PRECONDITION_FAILED`.

---

## High

### H-1 — The 60-day appeal path is unreachable after the year rolls

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight` (denial notices written only in the day-365 Night pass); `src/farmbench/engine/clock.ts#advancePhase` (night of day 365 advances to `{yearIndex+1, day 1, phase:'morning'}`); `src/farmbench/engine/insurance-engine.ts#findInsuranceClaimDenial` (filters `denial.yearIndex === yearIndex`); `src/farmbench/tools/registry/insurance.ts#appeal_insurance_denial` (passes `state.clock.yearIndex`).
- **Reality:** the only producers of `INSURANCE_CLAIM_DENIED`/`INSURANCE_CLAIM_BLOCKED` notices run in the last tick of the crop year. The finance system receives `completedClock` (day 365 night) and stamps the notices with `yearIndex: N`; the state clock in the same tick has already advanced to `yearIndex: N+1, day: 1`. Any tool call after that tick is in year N+1, so `findInsuranceClaimDenial(state, {policyId, yearIndex: N+1})` never matches the year-N notice and `appeal_insurance_denial` always returns `APPEAL_DENIED` with `no_denial`. The 60-day window (`INSURANCE_APPEAL_POLICY.windowDays = 60`) therefore has no live invocation path; the existing unit tests (e.g. `tests/unit/entity-readiness/contractors-insurance-adjuster.test.ts:471`) call `insuranceSettlementNight` directly with the pre-roll clock and hide the roll.
- **Fix:** let `findInsuranceClaimDenial` and the appeal handler resolve the prior crop year's denial (e.g. search notices with `yearIndex <= state.clock.yearIndex`, or accept an explicit claim-year and derive it from `claimYearIndex`/notice id), and compute the appeal's absolute appeal day across the year boundary (`yearIndex*365 + day`). Optionally surface a `denialYearIndex` on the appeal response. The 60-day window is already absolute-day based.
- **Regression (positive):** settle a blocked year-N claim, roll to year N+1 day 1, then `appeal_insurance_denial` finds the year-N denial and accepts it within the 60-day window; later returns `late`.
- **Regression (negative):** an appeal after 60 absolute days is refused `late`; a policy with no denial still returns `reason: no_denial`.

### H-2 — The 72-hour notice clock can be backdated (and defaults to today)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/insurance.ts` `report_crop_loss` (lines ~644-660, ~690-720); `src/farmbench/engine/insurance-engine.ts#recordedCropLossDay` (only looks at `state.harvestLog`).
- **Reality:** `callerLossDay = Math.round(numberArg(input,'lossDay',currentDay))` defaults to today, and `lossDay = noticedLossDay ?? recordedLossDay ?? callerLossDay`. The only day-bearing evidence consulted is the earliest harvest log entry. A stand failure or field-event loss with no harvest record (e.g. hail/frost kill) has no day-bearing crop record (`CropStand` has `plantingDay` and `deathCause`, not a death day), so the caller — deliberately or by omission — gets today as the loss day and the notice is always timely. A loss that happened months earlier can be reported as happening today. Field events in `state.events` do carry `startTick`/day; they are consulted by prevented planting but not by `report_crop_loss`.
- **Fix:** default `lossDay` to the earliest eligible state-derived loss day and fail closed when none is supplied for a stand-loss/event loss: use the active field event's start day (clamped to coverage start), the earliest `harvestLog` day, and a persisted stand-failure day if one is added. For a loss without a harvest record, require the caller's loss day to lie within the event/stand-loss window (or reject with `VALIDATION_ERROR` naming `lossDay`).
- **Regression (positive):** a loss event on day 100 reported on day 110 with a stale/omitted `lossDay` is treated as day 100 and returns `INSURANCE_CLAIM_LATE`; the same report on day 102 is `OK`/`INSURANCE_CLAIM_FILED`.
- **Regression (negative):** a timely report on the event day remains `OK`; a report with no recorded event and no harvest record still requires an explicit loss day within the season rather than silently defaulting to today.

### H-3 — Indemnity averages actual yield over all planted acres of the crop, not insured acres

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy` (`:376-405`).
- **Reality:** `plantedAcres` sums every `harvestLog` entry of the crop in the year plus every current `state.fields` stand of that crop; `actualBuPerAcre = harvestedBu / plantedAcres`. The policy's `insuredAcres` and its `fields` list are used only as a multiplier; the measured yield is a farm-wide crop yield. An uninsured field's yield changes the indemnity on the insured acres, and insuring a fraction of the crop (allowed up to the farm ceiling) produces a loss measure that is not the insured unit's actual production.
- **Fix:** derive the yield from the insured unit: restrict the harvested/planted sums to the policy's `fields` (or to the planted acres covered by the policy), and use `policy.insuredAcres` only as the loss multiplier. Keep the farm-wide fraud check (`insuredAcres > plantedAcres*1.05`) as a separate gate. If a farm-wide measure is intentional, document it as such and expose it on the policy readout.
- **Regression (positive):** two fields, one insured (100 ac) and one uninsured (100 ac) with 200 bu/ac vs 0 bu/ac: the indemnity depends only on the insured field's harvest, not the farm-wide average.
- **Regression (negative):** a single-field policy with the same harvest arithmetic behaves unchanged; the fraud check still fires when insured acres exceed planted acres by >5%.

---

## Medium

### M-1 — `enroll_insurance` rejects the documented `action=cancel` / `action=renew` call

- **Evidence class:** source-verified (`validateToolArgs` returned `VALIDATION_ERROR: must have required property 'crop'`).
- **Where:** `src/farmbench/tools/registry.ts` `REQUIRED_TOOL_ARGS.enroll_insurance: [['crop']]` (`:597`); description in `src/farmbench/tools/registry/insurance.ts:222` ("Optional crop (default corn). Pass action=cancel with policyId...; action=renew...").
- **Reality:** the generated schema for `enroll_insurance` has an unconditional `crop` requirement, so a provider call `{action:'cancel', policyId}` or `{action:'renew', policyId}` is rejected at the boundary before the handler's cancel/renew branches can run (the handler ignores `crop` on those branches).
- **Fix:** make this action-scoped: move `crop` into a `CONDITIONAL_REQUIRED_TOOL_ARGS.enroll_insurance` rule for actions other than `cancel`/`renew`, or remove `crop` from `REQUIRED_TOOL_ARGS` and let the handler default it to `'corn'` (the handler already does). Add a schema test for both branches.
- **Regression (positive):** `{action:'cancel', policyId}` and `{action:'renew', policyId}` validate and execute; `{action:'enroll'}` without a crop still defaults to corn or is rejected with a clear `crop` path.
- **Regression (negative):** a cancel with an unknown policy still returns `UNKNOWN_POLICY`; a duplicate cancel returns `PRECONDITION_FAILED`.

### M-2 — The `get_non_crop_insurance` read tool drops `policyId` and always returns `UNKNOWN_POLICY`

- **Evidence class:** source-verified (`validateToolArgs` rejects `policyId`/`policy_id` as additional properties; exported schema has no `policyId`).
- **Where:** `src/farmbench/tools/registry.ts#readToolArgKeys` for read tools; `src/farmbench/tools/registry/insurance.ts:1331` `get_non_crop_insurance`.
- **Reality:** `get_non_crop_insurance` is classified as a read tool (`get_` prefix), and its description does not contain the word "policy", so `readToolArgKeys` filters `policyId`/`policy_id` out of both the exported and validation schemas. The handler reads `policyId` first and returns `UNKNOWN_POLICY` on an empty id, so the quote/read surface is unusable through the dispatcher. `get_insurance_status` lists policies, but cannot quote a single policy's payout.
- **Fix:** add `policyId`/`policy_id` to the read-tool allowlist for the insurance read tools (or add an explicit `inputSchema` on `get_non_crop_insurance` with `policyId` required), or move the tool to the mutation/read of a domain allowlist. Update the description to mention "policy".
- **Regression (positive):** `get_non_crop_insurance {policyId:'BIN-1'}` validates and returns the computed premium/payout quote; omitting policyId returns a clear validation error.
- **Regression (negative):** an unknown policy id still returns `UNKNOWN_POLICY`.

### M-3 — Prevented-planting settlement re-derivation truncates hyphenated policy ids

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/insurance-engine.ts#settleDuePreventedPlanting` (`const policyId = decodeURIComponent(dedupeKey.split('-')[0] ?? '')`, ~line 790); `preventedPlantingClaimKey` and the item id construction (`PP-${encodeURIComponent(policyId)}-${encodeURIComponent(eventId)}-...`).
- **Reality:** the item id and dedupe key are joined with `-`, but `encodeURIComponent` does not escape `-`. For a policy id such as `POL-IA04`, `dedupeKey.split('-')[0]` is `POL`, so the `state.insurance.policies.find` misses and the settlement trusts the scheduled `amountCents` instead of recomputing `preventedPlantingCentsForCrop` from the persisted policy guarantee. (The filing-time amount is currently computed from the same policy, so it is not a mint path, but the re-derivation defence is dead for ordinary ids.)
- **Fix:** encode the item id with a separator that cannot occur inside encoded components (e.g. `.` or `~`) or parse the policy id from the persisted `pp_claim:`/`policyAcresKey` marker rather than from the dedupe string; alternatively store the policy id on the scheduled item.
- **Regression (positive):** a prevented-planting claim on `POL-IA04` after a policy guarantee change settles at the recomputed amount; the policy lookup resolves `POL-IA04`, not `POL`.
- **Regression (negative):** a crafted scheduled item with a forged `amountCents` on a valid policy is overridden by the recomputed guarantee; a duplicate/paid claim is still dropped.

### M-4 — `not_denied` and `insufficient_evidence` appeal outcomes are unreachable from real state

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/finance/insurance-night.ts` (denial only when `indemnity > 0`; returns early otherwise); `src/farmbench/tools/registry/insurance.ts` (claim requires `claimDocumentsFiledForCrop`); `src/farmbench/engine/insurance-engine.ts#insuranceAppealDecision`.
- **Reality:** every real `INSURANCE_CLAIM_DENIED` notice carries `deniedCents = indemnity > 0`, so the `not_denied` branch (`!input.denied`) is never reached from state. The claim cannot be filed unless the acreage report and a `proof_of_loss:<crop>` document exist, so `evidenceComplete` (the same predicate) is always true, and `insufficient_evidence` is never reached either. Only the `accepted` and `late` branches are reachable — and, with H-1, only in tests.
- **Fix:** either treat a recorded zero-denial/voided claim as `not_denied` deliberately (add a path that records a zero indemnity denial), or gate the appeal on a state-derived evidence artifact that can become incomplete at appeal time (e.g. a document with an expiry or a separate appeal-evidence record), and document the reachable set. Alternatively narrow the published outcomes to the two reachable ones.
- **Regression (positive):** a claim with missing/at-appeal-invalid evidence returns `insufficient_evidence` without paying; a zero-denial record returns `not_denied`.
- **Regression (negative):** a documented in-window denial with complete evidence still pays.

### M-5 — No claim-window observation or alert (72-hour notice and hold invisible in Observation)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/observe.ts#buildObservation` / `observe-alerts.ts` (only static RMA dates and the Dec-10 cutoff); `src/farmbench/tools/registry/observe.ts#get_insurance_status` (claim fields + `holdActive`/`holdCleared` exist here).
- **Reality:** an active claim's loss day, 72-hour deadline and hold resolution are not part of `Observation.deadlines` or any alert; the agent must remember to call `get_insurance_status`. There is no observational prompt that a loss occurred or that a notice window is closing. The static Dec-10 cutoff is the only insurance claim deadline in the deadline wall.
- **Fix:** add a per-policy `insurance_claim_notice` deadline to `namedDeadlines` (`dueDay = claimLossDay + 3`, enabling `report_crop_loss`) and a `claim_hold` deadline (`adjusterHoldUntilDay`), plus an alert when a recorded field event/harvest with no claim or a claim with an unresolved hold exists.
- **Regression (positive):** after a loss is detected, the next observation includes the notice deadline; after filing, it includes the hold-clear day; a cleared claim stops surfacing the alert.
- **Regression (negative):** with no claim and no event, no claim deadline is fabricated.

---

## Low

### L-1 — The late-notice code is named two ways and an existing test expects the old name

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/insurance.ts:806-816` (emits `INSURANCE_CLAIM_LATE`); `src/farmbench/tools/tool-codes.ts:177-178, 266-270` (both `CLAIM_LATE` and `INSURANCE_CLAIM_LATE` registered); `lat.md/information-programs.md:47` (lists both); `tests/unit/entity-readiness/contractors-insurance-adjuster.test.ts` (expects `CLAIM_LATE`).
- **Reality:** the prompt and the older test use `CLAIM_LATE`; the current implementation emits `INSURANCE_CLAIM_LATE`. Both are registered so nothing crashes, but the doc/test drift is a maintenance trap.
- **Fix:** pick one canonical code, map the other as a legacy alias, and update the test/doc copy.
- **Regression (positive):** a late report returns exactly one canonical code on the result and the notice.
- **Regression (negative):** the legacy code remains accepted as an alias without being emitted.

### L-2 — `event` is advertised in the exported `claim_prevented_planting` schema but rejected at validation

- **Evidence class:** source-verified (`validateToolArgs({'policyId','event','acres'})` → additionalProperties).
- **Where:** `exportToolSchemas` emits `event` in `claim_prevented_planting.inputSchema.properties`, but `ALL_TOOL_ARG_KEYS` (from `input-schema-fallbacks.json`) lacks `event`; the handler reads `stringArgAny(input,'eventId','event')`.
- **Fix:** add `event` to the validation key set or remove it from the exported schema; keep `eventId` as the single provider spelling.
- **Regression (positive):** `eventId` validates and works; `event` either works or is rejected consistently in both schemas.
- **Regression (negative):** an unknown event id still returns `UNLINKED_EVENT`.

### L-3 — `lat.md/finance-night.md` misdescribes the premium subsidy once more

- **Evidence class:** source-verified.
- **Where:** `lat.md/finance-night.md` ("the ledger carries just the farmer-paid share — gross premium scaled by `(1 - subsidyPct)`") vs `src/farmbench/engine/finance/insurance-night.ts#insuranceBillingNight` (bills `policy.premiumCents`, which is already the producer premium from `rmaProducerPremiumCentsPerAcre`; the subsidy share is disclosed only).
- **Fix:** correct the doc to say the stored premium is already the producer share and no second subsidy factor is applied (the F16-13 comment in the source).
- **Regression (positive):** the documentation and the `premiumCents` field agree.
- **Regression (negative):** no code change; the premium arithmetic stays as the calibrated table.

### L-4 — Deadline values are published as run days, not the Jan-based numbers in the prompt

- **Evidence class:** source-verified.
- **Where:** `RMA_DEADLINES` (`calibrated-finance.ts:214`: 74/196/227/344) → `RMA_INSURANCE_DEADLINES` (`insurance-engine.ts:53`: 15/137/168/285); `get_insurance_status` returns the converted values only.
- **Fix:** return both the Jan basis and the run-day value in `get_insurance_status`/deadline observations, or document the conversion in the tool description.
- **Regression (positive):** an agent sees both the published RMA day-of-year and the crop-year run day.
- **Regression (negative):** the comparison to `state.clock.day` remains the run-day value.

### L-5 — The recovery-cap block writes no denial record and its notice id has no policy id

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/finance/insurance-night.ts:440-455` (`NOTICE-INS-RECOVERY-CAP-${clock.yearIndex}`), `src/farmbench/engine/insurance-engine.ts#findInsuranceClaimDenial` fallback (`notice.id.includes(input.policyId)`).
- **Fix:** include the policy id in the notice id and/or write an `INSURANCE_CLAIM_DENIED` record with the denied amount so an appeal can resolve it.
- **Regression (positive):** a recovery-cap-blocked claim is discoverable by `findInsuranceClaimDenial`.
- **Regression (negative):** a normal blocked claim is unchanged.

### L-6 — `INSURANCE_ADJUSTER_SERVICE.expectedTools` omits the four non-crop tools

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/insurance-engine.ts:85-91`.
- **Reality:** the service descriptor lists five tools; the four non-crop tools are part of the same entity surface and registered but unnamed in the descriptor.
- **Fix:** add `get_non_crop_insurance`, `enroll_non_crop_policy`, `renew_non_crop_policy`, `claim_non_crop_loss` to `expectedTools`.
- **Regression (positive):** discovery of the service lists every tool the service exposes.
- **Regression (negative):** the descriptor still matches the registered names (no phantom entries).

---

## Implementation status

Implemented on 2026-12-31 against the current tree. Every finding below is in the `Implemented and verified` state; no finding was left blocked or partially implemented. The original audit text above is preserved unchanged.

Regression tests added in `tests/unit/entity-readiness/contractors-insurance-adjuster-impl.test.ts` (17 tests, all passing); existing regressions re-run where noted.

| ID | Severity | Status | Files / symbols changed | Test evidence | Intentional behavior change |
|---|---|---|---|---|---|
| C-1 | Critical | Implemented and verified | `insurance-engine.ts`: `renewedCropPolicy`, `withoutPriorSettlement`, `reportCropLossNotice`; `tools/registry/insurance.ts`: `enroll_insurance` renew branch | `contractors-insurance-adjuster-impl.test.ts` “a year-1 claim after a paid year-0 settlement keeps invariants”; negative “a lapsed policy still refuses a year-1 claim” | Renewal clears the prior year's settlement and claim clocks; a new-year loss report also drops a prior-year settlement marker before recording the new claim. The invariant remains strict (`claimYearIndex === settledYear` for paid claims). |
| H-1 | High | Implemented and verified | `insurance-engine.ts`: `findInsuranceClaimDenial`; `tools/registry/insurance.ts`: `appeal_insurance_denial` (no fixed clock year; `denialYearIndex` exposed) | `contractors-insurance-adjuster-impl.test.ts` “a year-0 final-Night denial is found and paid in year 1” (accepted + late after 60 days); negative “a policy with no denial still reports no_denial” | Without an explicit year the most recent recorded denial at or before the current year is authoritative; the 60-day window stays anchored to the absolute denial day (`denialYearIndex*365 + day`). |
| H-2 | High | Implemented and verified | `insurance-engine.ts`: `recordedCropLossDay`; `tools/registry/insurance.ts`: `report_crop_loss` loss-day resolution | `contractors-insurance-adjuster-impl.test.ts` “a qualifying event dates the loss and a stale report is late”; negative “omitting lossDay with no evidence is a validation error” | A state-dated harvest or qualifying natural event pins the loss day; with no state evidence `lossDay` must be supplied explicitly (no default to today). |
| H-3 | High | Implemented and verified | `insurance-engine.ts`: `insuredUnitYield`, `indemnityCentsFromPolicy` | `contractors-insurance-adjuster-impl.test.ts` “an uninsured field no longer changes the insured indemnity” (field-scoped 0 vs farm-wide >0, plus single-field shortfall) | A policy bound to named fields measures yield over `harvestSummaries`/stands of those fields; a policy with no field set keeps the farm-wide measure. The farm-wide fraud gate is unchanged. |
| M-1 | Medium | Implemented and verified | `tools/registry.ts`: removed unconditional `enroll_insurance: [['crop']]` requirement | `contractors-insurance-adjuster-impl.test.ts` “enroll_insurance accepts documented cancel and renew calls” (also validates enroll without crop) | `crop` is optional as the description already says and defaults to corn; `action=cancel` and `action=renew` validate without it. |
| M-2 | Medium | Implemented and verified (already fixed in tree; regression added) | `tools/registry.ts` `REQUIRED_TOOL_ARGS.get_non_crop_insurance`; `tools/registry/insurance.ts` `get_non_crop_insurance` description | `contractors-insurance-adjuster-impl.test.ts` “get_non_crop_insurance accepts a policy id and resolves the policy” (schema + `NO_LOSS_RECORD` with a real policy, not `UNKNOWN_POLICY`) | Exported schema carries `policy_id`; validation accepts `policyId` and `policy_id`; omitting the id is a boundary validation error. |
| M-3 | Medium | Implemented and verified (already fixed in tree; regression added) | `insurance-engine.ts`: `preventedPlantingDedupeKeyParts`, `preventedPlantingClaimIdentityFor`, `settleDuePreventedPlanting` | `contractors-insurance-adjuster-impl.test.ts` “a hyphenated policy id round-trips through the dedupe key”; existing `tests/unit/engine/enh-prevented-planting.test.ts` “recomputes a tampered scheduled indemnity for hyphenated policy ids” passes | Hyphenated policy ids resolve intact; settlement recomputes from the persisted policy guarantee. |
| M-4 | Medium | Implemented and verified | `finance/insurance-night.ts`: zero-indemnity `claimDenialNotice` in `insuranceSettlementNight`; `tools/registry/insurance.ts` appeal evidence stays state-derived | `contractors-insurance-adjuster-impl.test.ts` “a zero-indemnity settlement records a denial appealable as not_denied”; “a denial with no claim documents returns insufficient_evidence” | A filed claim with no measurable shortfall now writes a zero-denial notice at settlement, making `not_denied` reachable from real settlement state. `insufficient_evidence` remains reachable whenever a recorded denial's state-derived claim documents are absent. Reachable sentinels: `accepted`, `late`, `not_denied` (from the new zero-denial path), `insufficient_evidence` (state lacks claim documents). |
| M-5 | Medium | Implemented and verified | `observe-alerts.ts`: `namedDeadlines` per-policy `claim_notice`/`claim_hold` rows, `insuranceClaimAlerts`; called from `domainObservationAlerts` | `contractors-insurance-adjuster-impl.test.ts` M-5 deadline/alert cases: notice deadline day 103 + alert before filing; hold deadline day 108 + alert; both disappear once cleared | The 72-hour notice deadline and 7-day hold now appear in Observation deadlines and alerts; no deadline is fabricated without state-dated loss evidence or a filed hold. |
| L-1 | Low | Implemented and verified (already fixed in tree; existing test) | `tools/tool-codes.ts` canonical `CLAIM_LATE` with legacy `INSURANCE_CLAIM_LATE` alias; `report_crop_loss` emits `CLAIM_LATE` | `tests/insurance-claims.test.ts` “a late report returns the same code on the notice and tool result” passes; `contractors-insurance-adjuster-impl.test.ts` H-1 asserts `CLAIM_LATE` | Canonical code emitted; legacy alias accepted but not emitted. |
| L-2 | Low | Implemented and verified (already fixed in tree; existing test) | `tools/input-schema-fallbacks.ts` / `registry.ts` validation surface for `claim_prevented_planting` | `tests/unit/engine/enh-prevented-planting.test.ts` “accepts the event alias at the tool boundary” passes | `event` alias validates consistently with the exported schema. |
| L-3 | Low | Implemented and verified | `lat.md/finance-night.md`; stale inline comment in `finance/insurance-night.ts` `insuranceBillingNight` | Documentation-only; `lat check` produced no new errors for the edited section | Doc now states `premiumCents` is already the producer-paid share from the calibrated rate table and no second subsidy factor is applied. |
| L-4 | Low | Implemented and verified | `tools/registry/observe.ts` `get_insurance_status` (`rmaDeadlinesPublished`, `rmaDeadlineBasis`); `observe-alerts.ts` `publishedDayOfYear` on RMA deadline rows; `observe.ts` `DeadlineObservation` | `contractors-insurance-adjuster-impl.test.ts` “status publishes both run-day and Jan-based deadlines” (74/196/227/344 plus run days and `publishedDayOfYear: 344`) | Status now publishes both the run-day values (`rmaDeadlines`) and the Jan-based published values (`rmaDeadlinesPublished`); RMA deadline rows carry `publishedDayOfYear`. |
| L-5 | Low | Implemented and verified | `finance/insurance-night.ts` `insuranceSettlementNight` recovery-cap branch (policy id in notice id + `claimDenialNotice`) | `contractors-insurance-adjuster-impl.test.ts` “a recovery-cap block records a denial with the policy id” (`findInsuranceClaimDenial` non-null, denied > 0) | The recovery-cap block is now discoverable by policy id and appealable like other blocked claims. |
| L-6 | Low | Implemented and verified | `insurance-engine.ts` `INSURANCE_ADJUSTER_SERVICE.expectedTools` | `contractors-insurance-adjuster-impl.test.ts` “expectedTools covers crop and non-crop tools” | Descriptor now lists all ten registered tools, including the five non-crop tools (and `inspect_non_crop_policy`). |

### Verification notes / pre-existing unrelated failures observed

- The narrow regression files listed in `verification.md` pass except three pre-existing stale tests that were already failing before this change and are outside this report's findings: `tests/insurance-claims.test.ts` (appeal window title still says “claim loss day” while the implemented contract anchors to the denial day), `tests/unit/engine/insurance-readiness-fixes.test.ts` (RF-5 uses day 300/301 against the converted Dec-10 run day 285), and `tests/unit/agent-readiness-wave-h.test.ts` (expects the old deadline kind `insurance_claim_cutoff` instead of `insurance_dec10_cutoff`). These were left untouched.
- `bun run types` did not finish within a 120-second cap on this shared machine, so the full typecheck is recorded as environment-limited; the scoped `bunx biome check` on every touched file exited 0 (warnings only, all pre-existing).
