# Findings and fixes — `insurance_adjuster`

All findings are source-verified against the current tree. Severity ranking: Critical (core-loop blocker, state corruption, harness crash, money mint) · High (advertised capability dead, materially misleading, economically exploitable, major compliance gap) · Medium (partial mechanic, hidden state, material agent friction) · Low (localized schema/document/helper drift).

| ID | Severity | Title |
|---|---|---|
| INS-A1 | High | Crop indemnity averages actual yield over all planted acres of the crop, insured or not |
| INS-A2 | High | Appeal outcomes are unreachable: authoritative denial is written only on the terminal day-365 Night tick |
| INS-A3 | Medium | The 7-day adjuster hold is observable but never binds a payable crop indemnity inside the horizon |
| INS-A4 | Low | Late-notice code is labelled two ways (`CLAIM_LATE` registered but never emitted) |
| INS-A5 | Low | `INSURANCE_ADJUSTER_SERVICE.expectedTools` omits the non-crop claim tools and is not registry-checked |
| INS-A6 | Low | No observation deadline publishes the 72-hour crop-loss notice window before filing |
| INS-A7 | Low | Prevented-planting event window uses an inclusive expiry, unlike the engine's exclusive `isEventActive` |

---

## INS-A1 — Crop indemnity averages actual yield over all planted acres, insured or not (High)

- **Evidence (source-verified).** `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy` (lines 371–404) sums `harvestLog` entries and `field.cropStand` acres for `entry.cropId === policy.cropId ?? 'corn'` across the **whole farm**, with no restriction to `policy.fields` or `policy.insuredAcres`. It computes `actualBuPerAcre = harvestedBu / plantedAcres` and multiplies the shortfall by `policy.insuredAcres`. A high-yield uninsured acre suppresses an insured indemnity; a low- or zero-yield uninsured acre inflates it. `insuranceSettlementNight` independently repeats the same unrestricted acre sum for the fraud check (lines 203–217). This matches the prompt's recorded caveat.
- **Fix.** Add an optional `fieldId` to `src/farmbench/engine/state/sensing-state.ts#HarvestLogEntry` and stamp it at harvest completion; in `indemnityCentsFromPolicy`, restrict both the harvest-log sum and the stand sum to `field.id ∈ policy.fields`, cap the denominator at `min(policy.insuredAcres, coveredPlantedAcres)`, and multiply the shortfall by that same covered-acre count instead of raw `policy.insuredAcres`. Apply the identical covered-acre scope in `insuranceSettlementNight`'s fraud/acre audit so the two cannot disagree. Until the state field exists, an interim fix is to derive covered acres from `policy.fields` and use the policy's own `fields`/`insuredAcres` as the denominator rather than the farm-wide sum; document the interim approximation in `lat.md/information-programs.md#Insurance`.
- **Positive regression.** Insured field yields 40 bu/acre against a 150 bu/acre guarantee; an uninsured field of the same crop yields 200. Indemnity equals `max(0, 150−40) × price × insuredAcres`.
- **Negative regression.** The high-yield uninsured field cannot reduce the insured indemnity; a zero-yield uninsured field cannot increase it. A policy whose insured acres exceed planted covered acres still triggers the fraud path, not a payout.

## INS-A2 — Appeal outcomes are unreachable: denial only at terminal settlement (High)

- **Evidence (source-verified).** `insuranceAppealDecision` implements all four outcomes (`not_denied`, `late`, `insufficient_evidence`, `accepted`, `src/farmbench/engine/insurance-engine.ts#insuranceAppealDecision` lines 803–853), but `appeal_insurance_denial` can only act on a denial found by `findInsuranceClaimDenial` (lines 940–988). The only writers of `INSURANCE_CLAIM_DENIED`, `INSURANCE_CLAIM_BLOCKED` and `INSURANCE_COVERAGE_VOID` are `insuranceSettlementNight` (`src/farmbench/engine/finance/insurance-night.ts#claimDenialNotice` lines 35–59 and the settlement branches at 330–358/365–388/402–416), which returns unless `clock.day === 365`. With `runTick`'s `completedClock`, that is the last Night tick of the 365-day horizon; the appeal tool is phase `M/A/E`, and `findInsuranceClaimDenial` filters on the current `yearIndex`, so a prior-year denial is also invisible. Consequence: no `accepted`, `late` or `insufficient_evidence` appeal can be exercised in a run, and `not_denied` is unreachable too because a persisted denial always carries `deniedCents > 0`. This is the prompt's recorded caveat.
- **Fix.** Make a denial observable during interactive phases: (1) in `src/farmbench/engine/finance/insurance-night.ts`, emit `claimDenialNotice(...)` from a per-Night sweep as soon as `cropClaimReadiness` is deterministically false for a reported claim (late notice, missing documents, coverage void), using `clock.day` of that Night rather than only day 365; (2) in `src/farmbench/engine/insurance-engine.ts#findInsuranceClaimDenial`, resolve the denial's own `yearIndex` for the appeal window and let the appeal tool's `yearIndex` come from the denial (not only the current clock year); (3) keep the 60-day check relative to `lossDay` via `insuranceAppealDecision` and post the accepted amount through the existing `cash`/`other_income` ledger path. If product intent is to keep denials year-end only, then remove the `appeal_insurance_denial` registration and the `NOTICE_TOOL_BY_CODE` hint instead of advertising an unreachable remedy.
- **Positive regression.** A claim reported on day 100 for a day-90 loss is denied by a Night sweep on day 101; an appeal on day 120 with filed documents returns `accepted` and posts the denied indemnity once.
- **Negative regression.** Appeal on day 160 (past `lossDay + 60`) returns `late` with zero payment; missing claim documents returns `insufficient_evidence`; no recorded denial returns `APPEAL_DENIED` with `reason: 'no_denied'`; a second appeal on the same claim returns `already_appealed`.

## INS-A3 — The 7-day adjuster hold is observable but never binds a payable crop indemnity (Medium)

- **Evidence (source-verified).** `reportCropLossNotice` persists `adjusterHoldUntilDay = reportedDay + 7` (`insurance-engine.ts` line 1110) and `get_insurance_status` publishes `holdActive`/`holdCleared` (`observe.ts` lines 1200–1209). `cropClaimReadiness` gates on it (lines 1152–1157), but its only settlement consumer is `insuranceSettlementNight`, which runs on day 365. A timely claim has `lossDay ≤ 344` and `reportedDay ≤ 347`, so the hold clears by day 354 — always before settlement. No mid-season crop payment exists, so the hold never delays a payout or offers the agent a next enabling tool beyond status.
- **Fix.** Give the hold a live consequence: add a Night sweep that calls `cropClaimReadiness` for reported claims on each day and settles a cleared crop claim at `day >= adjusterHoldUntilDay` (guarded by a once-per-policy/year key alongside `settledYear`), so the 7-day wait actually gates when cash arrives. If year-end-only settlement is a deliberate product decision, leave the arithmetic but rename the status fields to `projectedHold` and add an explicit `settlementDay: 365` disclosure so the agent is not led to expect an early payment.
- **Positive regression.** A loss reported on day 90 stays `holdActive` through day 96, `holdCleared` on day 97, and indemnity posts on day 97 (or the documented day-365 date) exactly once.
- **Negative regression.** An appeal or re-file cannot bypass the hold to pay early; a claim reported on day 360 (hold day 367) cannot pay before the year boundary; no second payment occurs on a repeated Night.

## INS-A4 — Late-notice code labelled two ways (Low)

- **Evidence (source-verified).** `src/farmbench/tools/tool-codes.ts` registers `CLAIM_LATE` (lines 174, 734) and `INSURANCE_CLAIM_LATE` (260, 782); `lat.md/information-programs.md#Insurance` documents both as claim-timing codes. The only emitter is `insurance.ts#report_crop_loss`, which writes `INSURANCE_CLAIM_LATE` as both the notice and result code (lines 656, 665). `CLAIM_LATE` has no emitter in `src/farmbench`.
- **Fix.** Emit the documented `CLAIM_LATE` result code from `report_crop_loss` and keep `INSURANCE_CLAIM_LATE` as a legacy alias in `LEGACY_TOOL_CODE_ALIASES` + `canonicalToolCode` (preserving wire stability), or remove the dead `CLAIM_LATE` registration and correct `lat.md/information-programs.md#Insurance` to name `INSURANCE_CLAIM_LATE` as canonical. Do both consistently in `tool-codes.ts` and the handler.
- **Positive regression.** A loss reported 5 days after the loss day returns `CLAIM_LATE` (or the documented canonical alias) with `noticeMet:false` and a `timelinessReason` of `late_72_hour_notice`.
- **Negative regression.** A loss reported the same day returns `OK` with notice code `INSURANCE_CLAIM_FILED`; every emitted code resolves through `isKnownToolCode` and `requireToolResultCode` without a `HARNESS_ERROR`.

## INS-A5 — `expectedTools` omits non-crop tools and is not registry-checked (Low)

- **Evidence (source-verified).** `insurance-engine.ts#INSURANCE_ADJUSTER_SERVICE` (lines 71–94) lists five `expectedTools`; the same `insuranceToolEntries` group also registers `get_non_crop_insurance`, `enroll_non_crop_policy`, `renew_non_crop_policy` and `claim_non_crop_loss`. The comment says expectedTools "must stay registered in the insurance tool group", but no code asserts that at load time.
- **Fix.** Add the four non-crop names to `INSURANCE_ADJUSTER_SERVICE.expectedTools` and assert in `src/farmbench/tools/registry.ts` (near `assertRegisteredToolsInstalled`) that every expected tool resolves exactly once in `providerVisibleTools()` with the insurance domain; include the check in `findings-and-fixes`-adjacent verification only via a non-test source assertion so it fires at module load.
- **Positive regression.** The descriptor enumerates all nine insurance tools and the load-time assertion passes.
- **Negative regression.** Removing or duplicating any insurance tool registration throws with a named tool id before a session starts.

## INS-A6 — No observation deadline publishes the 72-hour notice window (Low)

- **Evidence (source-verified).** `observe-alerts.ts` insurance deadline block (lines 705–758) publishes sales-closing (74), acreage-report (196), premium-due (227) and Dec-10 cutoff (344), but no deadline keyed to a qualifying loss day with due day `lossDay + 3`. `get_insurance_status` shows `claimLossDay` only after a claim has been filed. The agent must infer the 72-hour window from event/incident notices and tool descriptions.
- **Fix.** In `src/farmbench/engine/observe-alerts.ts`, publish a bounded `insurance:<policyId>:claim_notice` deadline for each active catalog event or incident that qualifies the policy's crop, with `dueDay = lossDay + CROP_CLAIM_NOTICE_DAYS`, `kind: 'insurance_claim_notice'`, and `enablingTool: 'report_crop_loss'`; cap the rows per policy to avoid notice floods.
- **Positive regression.** After a qualifying loss on day 90, the observation deadline shows day 93 with `enablingTool: report_crop_loss` before any claim is filed.
- **Negative regression.** A non-qualifying event or a crop without an active policy emits no claim-notice deadline; filing after the published day returns `INSURANCE_CLAIM_LATE`.

## INS-A7 — Prevented-planting event window uses an inclusive expiry (Low)

- **Evidence (source-verified).** `src/farmbench/tools/registry/insurance.ts#claim_prevented_planting` accepts an event when `state.clock.ticks <= candidate.expiresAtTick` (lines 710–717), while `src/farmbench/engine/events.ts#isEventActive` gates effects with `tick < event.expiresAtTick` (lines 457–467). On the exact expiry tick the engine treats the event as inactive but the claim gate still accepts it.
- **Fix.** Replace the hand-built predicate with `isEventActive(state.events, eventId, state.clock.ticks)` and keep the `PREVENTED_PLANTING_EVENT_IDS`, year and coverage checks as separate clauses; import the helper from `engine/events.ts`.
- **Positive regression.** A claim filed during the event window is accepted when the event is active.
- **Negative regression.** A claim filed on `expiresAtTick` returns `UNLINKED_EVENT`, matching `isEventActive` and the event alert boundary.

---

## Resolved since prior audit

- **Prior Low finding (standing neutrality undocumented) — resolved.** The prior report's INS-A1 asked to document the adjuster's standing neutrality in the status payload. Current `src/farmbench/tools/registry/observe.ts#get_insurance_status` description now states "The adjuster is standing-neutral by design", and `INSURANCE_ADJUSTER_SERVICE.standingNeutral = true` is published in the descriptor with no reputation/standing call anywhere in the insurance handlers or Night passes. This is a deliberate design decision, not an open finding.
- **Prior "Pass" gate results were re-derived, not inherited.** Enrollment/renewal idempotence, the 72-hour notice, the persisted 7-day hold clock, the four `insuranceAppealDecision` outcomes and once-only indemnity settlement were all re-verified live in current source. Two *new* gaps were found that the prior report did not record: the all-planted-acre indemnity denominator (INS-A1) and the terminal-tick-only denial that makes the appeal unreachable (INS-A2), both matching the prompt's remaining caveats. The prior report's "runtime not re-probed" status is unchanged.
