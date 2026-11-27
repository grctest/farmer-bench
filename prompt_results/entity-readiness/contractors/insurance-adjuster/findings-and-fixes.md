# Findings and fixes — insurance adjuster

Ranked by severity. All findings are **source-verified** from current `src/` unless stated. No runtime probe was performed; no success claim is made. Severity: Critical = core-loop blocker, state corruption, harness crash or money mint; High = advertised capability dead, materially misleading, economically exploitable or major compliance gap; Medium = partial mechanic, hidden state or material agent friction; Low = localized schema/document/helper drift.

Counts: **5 Critical, 1 High, 8 Medium, 2 Low** (16 total).

---

## IA-01 — Critical — Duplicate crop-loss notice id fails the invariant hub on the next tick

**Stages:** 2, 4, 5, 8, 10, 13.

`report_crop_loss` builds its notice id as `NOTICE-INS-CLAIM-${policyId}-${yearIndex}-${reportedDay}` (`src/farmbench/tools/registry/insurance.ts:229`). A second call in a later round of the same day with the same policy and reported day is not cached (the dispatcher idempotency key includes `roundsUsed`, `src/farmbench/runner/dispatcher.ts#idempotencyKey:775-793`) and `reportCropLossNotice` only rejects a settled policy (`src/farmbench/engine/insurance-engine.ts:599-601`). The result is two notices with the same id; `assertStateInvariants` → `assertUniqueIds` (`src/farmbench/engine/state/invariants.ts:826-829`) throws `state contains duplicate notice IDs` on the next `runTick` (`src/farmbench/engine/tick.ts:102-104`) — a harness fault from a legal agent action.

**Fix:** In `tools/registry/insurance.ts#report_crop_loss`, before appending, look for an existing notice with the computed id (or use `src/farmbench/core/ids.ts#uniqueNoticeId`) and return a registered `ALREADY_FILED` result with the original notice data instead of appending. Optionally gate on `claimYearIndex === yearIndex` in `reportCropLossNotice`.

- **Positive regression:** two `report_crop_loss` calls with identical args in different rounds of the same day → first `OK`, second `ALREADY_FILED`; one notice; `runTick` and `assertStateInvariants` pass.
- **Negative regression:** current code with the same two calls → two notices with identical ids; `runTick` throws the duplicate-id TypeError.

---

## IA-02 — Critical — Non-crop claim pays on an undamaged asset, double-pays, and duplicates its notice id

**Stages:** 2, 5, 8, 10, 13.

`deriveNonCropLossCents` falls back to the insured asset's book value when no incident or event is present (`src/farmbench/engine/non-crop-insurance.ts:512-517`), so `claim_non_crop_loss` returns a positive payout for an intact machine/structure (`tools/registry/insurance.ts:762-800`). There is no per-policy/per-year/per-event claim marker (only a count increment at `insurance.ts:834-849`), and the notice id `NOTICE-NONCROP-CLAIM-${policyId}-${yearIndex}-${day}` (`:853`) repeats on a second same-day call. The same call posts `cash`/`other_income` again (`:817-833`) and then fails the invariant hub as in IA-01.

**Fix:** Remove or strictly gate the `asset` fallback in `engine/non-crop-insurance.ts#deriveNonCropLossCents` so a claim requires a recorded incident or active event on the insured asset; add a `(policyId, incidentId|eventId, yearIndex)` claim key in `programsState.funds`, reject repeats with `ALREADY_FILED`, and deduplicate the notice id via `uniqueNoticeId`.

- **Positive regression:** enroll a policy on a machine with no incident/event, then `claim_non_crop_loss` → `NO_LOSS_RECORD`, cash unchanged; with a real incident → one payout; repeat → `ALREADY_FILED`.
- **Negative regression:** current code pays twice on the same day and leaves two identical notice ids; next tick throws and cash exceeds documented loss.

---

## IA-03 — Critical — Prevented-planting indemnity is repeatable for each active event day

**Stages:** 2, 5, 7, 10, 13.

`claim_prevented_planting` creates a scheduled item with `itemId = PP-${policyId}-${eventId}-${yearIndex}-${day}` and only dedups against items still in `state.scheduled` (`tools/registry/insurance.ts:346-349`). `settleDuePreventedPlanting` pays and then removes the item (`src/farmbench/engine/insurance-engine.ts:286-312`). An active event with a multi-day tick window (e.g. `drought` 28 ticks, `flood` 12 ticks) therefore supports one full indemnity per day, with no per-event cap, no planted-acres check and no policy-active check.

**Fix:** Add a consumed-event marker in `programsState.funds` keyed by `(policyId, eventId, yearIndex)` in `tools/registry/insurance.ts#claim_prevented_planting`, check it before creating the scheduled item, and write it atomically with the item; alternatively keep a terminal `settled` item rather than removing it in `settleDuePreventedPlanting`.

- **Positive regression:** two PP claims for the same policy/event/year → `OK` then `ALREADY_FILED`; exactly one `PREVENTED_PLANTING_PAID` notice and one ledger posting.
- **Negative regression:** current code accepts one claim per day during the event and pays the full 55%/60% guarantee each time; NAV rises without a new loss.

---

## IA-13 — Critical — The 72-hour notice window is caller-backdatable

**Stages:** 4, 6.

`report_crop_loss` reads `lossDay` and `reportedDay` directly from agent arguments (`tools/registry/insurance.ts:175-178`) and `reportCropLossNotice` checks only `reportedDay >= lossDay` and the 1..365 range (`src/farmbench/engine/insurance-engine.ts:589-608`). Nothing requires `reportedDay <= state.clock.day`. An agent reporting on day 200 can submit `lossDay:100, reportedDay:102`, pass the 72-hour gate and be `ready` at settlement, while the actual notice is stamped with `state.clock.day` (`insurance.ts:230`). Non-crop notice has the same defect (`insurance.ts:527-532,778-787`; `engine/non-crop-insurance.ts:103-115`). The Dec-10 cutoff still applies because it tests `lossDay` (`calibrated-finance.ts:218-220`).

**Fix:** In both handlers, clamp/validate `reportedDay` to `state.clock.day` (and `lossDay <= state.clock.day`), rejecting future or backdated reports with `VALIDATION_ERROR`; derive `lossDay` from a recorded event/incident where one exists instead of trusting the caller. Keep `ignoredArgs` disclosure for any rejected override.

- **Positive regression:** on day 200, `lossDay:100, reportedDay:102` → `VALIDATION_ERROR` with `reason: 'report date cannot precede the current day'`; a same-day report of a day-199 loss is accepted only if within 3 days.
- **Negative regression:** current code returns `OK`/`INSURANCE_CLAIM_FILED` for the backdated pair and the claim settles at full indemnity.

---

## IA-14 — Critical — Full guarantee is paid on an unplanted acre (indemnity without a covered event)

**Stages:** 6, 8, 10, 12.

`insuranceSettlementNight` computes `actualBuPerAcre = plantedAcres > 0 ? harvestedBu / plantedAcres : 0` (`engine/finance/insurance-night.ts:119`) and its fraud guard only fires when `insuredAcres > Math.max(1, plantedAcres) * 1.05` (`:126-129`). A 1-acre policy with nothing planted therefore escapes fraud (1 ≤ 1.05), gets `actualBuPerAcre = 0`, and pays `164 bu/ac × 475¢ × 1 ac = 77,900¢` (`:178-183`) for ≈668¢ of farmer premium. `cropClaimReadiness` requires only notice/documents/hold, not a verified covered loss (`engine/insurance-engine.ts:639-663`).

**Fix:** In `engine/finance/insurance-night.ts#insuranceSettlementNight`, require `plantedAcres > 0` (and a state-backed loss event or measured shortfall against planted acres) before computing indemnity; tighten the fraud bound to `insuredAcres > plantedAcres * 1.05` with an explicit zero-planting branch that emits `INSURANCE_FRAUD` and pays zero.

- **Positive regression:** enroll 1 acre, no planting, file a timely documented claim → day-365 settlement pays 0 with `INSURANCE_FRAUD`/`INSURANCE_COVERAGE_VOID`-style notice; cash and NAV unchanged apart from premium.
- **Negative regression:** current code posts ≈77,900¢ for the unplanted acre and NAV rises by the same amount.

---

## IA-04 — High — Appeal is effectively unreachable and its 60-day clock is anchored to the loss, not the denial

**Stages:** 4, 7, 12.

`INSURANCE_CLAIM_DENIED` is defined and parsed (`src/farmbench/engine/insurance-engine.ts:376,403-435`) but never written anywhere in current source. The fallback in `findInsuranceClaimDenial` (`:492-515`) only recognises `INSURANCE_CLAIM_BLOCKED`/`INSURANCE_FRAUD` notices, which `insuranceSettlementNight` emits only at day 365 Night (`engine/finance/insurance-night.ts:95-97,217-239`). Night is non-interactive (`runner/dispatcher.ts:1015-1035`) and the evening→night→next-morning cascade (`runner/phase-advance.ts#advanceInteractivePhase:225-236`) leaves no in-season appeal round. Even if called, `appeal_insurance_denial` computes `lossDay = yearIndex*365 + denial.lossDay` and `appealDay = yearIndex*365 + state.clock.day` (`insurance.ts:428-429`), so a day-365 appeal is `late` for any loss before day 305 (`insurance-engine.ts:351-358`). `INSURANCE_COVERAGE_VOID` denials are unappealable.

**Fix:** Emit an authoritative `INSURANCE_CLAIM_DENIED` notice (via `insuranceDenialNoticeId`) at the moment a claim is blocked, store the denial day, and anchor `insuranceAppealDecision`'s `appealDay`/`deadlineDay` to that denial day; include coverage-void denials in `findInsuranceClaimDenial`; let the handler derive `denied` from the found denial instead of hard-coding `true` (`insurance.ts:427`); add a notice-to-tool mapping in `observe-alerts.ts#NOTICE_TOOL_BY_CODE` for `INSURANCE_CLAIM_BLOCKED`/`INSURANCE_CLAIM_DENIED` → `appeal_insurance_denial`.

- **Positive regression:** a late notice on day 100 produces a denial notice on day 100; appeal on day 120 → `overturned: true`, `reason:'accepted'`, cash posted once; appeal on day 170 → `reason:'late'`.
- **Negative regression:** current 365-day path either finds no denial or returns `APPEAL_DENIED`/`late`; no appeal ever pays.

---

## IA-05 — Medium — Proof-of-loss completeness is caller-self-attested

**Stages:** 2, 3, 4.

`claimDocumentsFiledForCrop` (`engine/insurance-engine.ts:557-574`) is satisfied by any `program_doc:*` entry whose text contains `proof_of_loss` or the crop id. The only writer of such entries is `close_program_documents` (`tools/registry/programs.ts:925-1019`), which records whatever `documents` strings the caller supplies (`:967-999`). The handler correctly ignores caller `documentsComplete` (`tools/registry/insurance.ts:179-185`), but the persisted gate itself is trivially forgeable.

**Fix:** Derive the proof-of-loss marker from a recorded loss/incident id in state (`state.extendedSystems.incidents` or a dedicated proof-of-loss seam) and validate it against the crop and year, rather than accepting arbitrary `documents` strings in `close_program_documents`.

- **Positive regression:** `close_program_documents` with an unknown document string does not satisfy `claimDocumentsFiledForCrop`; a proof tied to a recorded incident does.
- **Negative regression:** current code accepts `documents:['corn']`, `requiredDocuments:['corn']` and unlocks crop claims for that crop.

---

## IA-06 — Medium — The 7-day adjuster hold is a stored date, not an independent clock

**Stages:** 2, 3, 5.

`CROP_ADJUSTER_HOLD_DAYS = 7` (`engine/insurance-engine.ts:533`) is written as `reportedDay + 7` (`:616`) and read once by `cropClaimReadiness` at day-365 settlement (`:656-661`; only caller `insurance-night.ts:217`). `runTick` (`engine/tick.ts:80-106`) never advances or publishes hold progress. Because any timely claim has `lossDay ≤ 344` and `reportedDay ≤ 347`, the hold always clears before day 365; the Dec-10 cutoff already excludes later claims. The hold therefore cannot change any outcome.

**Fix:** Either expose a per-day readiness transition (e.g. a Night pass that publishes `INSURANCE_ADJUSTER_HOLD_CLEARED` when `clock.day >= adjusterHoldUntilDay`, with settlement reading that state) or document and describe the hold honestly as a display-only projected date in `tools/registry/insurance.ts` descriptions and `get_insurance_status`.

- **Positive regression:** a timely claim shows `holdActive` until the hold day and `holdCleared` afterwards in `get_insurance_status`; settlement before clearance withholds indemnity.
- **Negative regression:** current code shows `adjusterHoldUntilDay` but settlement outcome never depends on reaching it for any accepted loss.

---

## IA-07 — Medium — No crop renewal, cancellation or lapse seam; duplicate crop policy ids allowed

**Stages:** 5, 8, 12.

`InsurancePolicy` has no status/lapse field (`engine/insurance-engine.ts:41-78`), `insuranceToolEntries` has no crop cancel/renew tool (`tools/registry/insurance.ts:57-878`), and `enroll_insurance` appends a new policy with a default id derived from the policy count (`:115-145`). Explicit duplicate `policyId` values are never rejected and `assertUniqueIds` (`engine/state/invariants.ts:789-844`) has no insurance-policy collection.

**Fix:** Add `cancel_insurance`/`renew_insurance` crop entries that transition an explicit `status`/`coverageYearIndex` on the policy, reject duplicate `policyId` in `enroll_insurance`, and add an `assertInsuranceState` validator to `engine/state/invariants.ts#assertStateInvariants` checking unique policy ids and valid status transitions.

- **Positive regression:** enrolling an existing `policyId` → `ALREADY_FILED`; cancel then claim → `UNKNOWN_POLICY`/`POLICY_INACTIVE` and no payout.
- **Negative regression:** current code creates two policies with the same id and both are iterated by settlement.

---

## IA-08 — Medium — Provider-facing schema omits insurance evidence aliases while dispatch accepts them

**Stages:** 1, 2, 5.

`claim_non_crop_loss` and `get_non_crop_insurance` handlers read `incidentId`/`incident_id` and `event`/`eventId` (`tools/registry/insurance.ts:539-541,763-765`), but `fallbackArgKeysFor` (`tools/input-schema-fallbacks.ts:574-590`) merges only the per-tool JSON keys and `COMMON_TOOL_ARG_KEYS`; `incidentId`/`incident_id` are absent from the closed exported schema for those two tools while present in the broad dispatch schema (`registry.ts#validationSchemaFor:221-240`, `ALL_TOOL_ARG_KEYS`). The `event` alias is likewise absent. Conversely, appeal/preview schemas expose `deniedCents`, `appealDay`, `evidenceComplete`, `windowDays` that the handler ignores (with `ignoredArgs` disclosure).

**Fix:** Add `incidentId`, `incident_id`, `event` to `COMMON_TOOL_ARG_KEYS` in `tools/input-schema-fallbacks.ts` (or the per-tool entries in `input-schema-fallbacks.json`); mark ignored appeal arguments with `description: 'ignored; derived from state'` in the generated schema and keep them in `ignoredArgs`.

- **Positive regression:** exported schema for `claim_non_crop_loss` accepts `incidentId` and a payout traces `lossSource:'incident'`.
- **Negative regression:** a native tool caller cannot send `incidentId` under the closed schema even though dispatch would accept it.

---

## IA-09 — Medium — No named adjuster identity, service id or counterparty state

**Stages:** 1, 6, 11.

There is no named adjuster person anywhere in `src/` or non-test docs (repository-wide name search); the relationship is entirely code-driven (`engine/insurance-engine.ts`, `engine/non-crop-insurance.ts`). `get_insurance_status` (`tools/registry/observe.ts:1052-1107`) returns a policy record, not a provider identity, and `get_standing` (`:1127-1150`) has no claim-specific band. Per the prompt this is a discovery gap to flag rather than a policy record to be treated as a provider identity.

**Fix:** Publish an explicit adjuster-service descriptor (id, name, domain, expected tools/evidence, and `standingNeutral: true`) in the `get_insurance_status` readout and in the tool descriptions; do not invent a cosmetic reputation effect.

- **Positive regression:** `get_insurance_status` returns a service descriptor and the agent can enumerate the adjuster's required evidence/tools without guessing.
- **Negative regression:** current status read exposes only policies/premiums/claim counts with no counterparty identity.

---

## IA-10 — Low — Stale deadline numbers in design prose and pre-enrollment invisibility

**Stages:** 3.

`lat.md/information-programs.md` and the prompt describe sales-closing 15 / acreage-report 137 / premium-due 200, while shipped calibrated deadlines are 74 / 196 / 227 / 344 (`engine/calibrated-finance.ts#RMA_DEADLINES:165-174`). `createInsurancePolicy` retains 15/137/200 only as a fallback for callers that pass no deadlines (`insurance-engine.ts:108-112`), which `enroll_insurance` never does (`insurance.ts:138`). `namedDeadlines` publishes these only for policies already in state (`observe-alerts.ts:402-424`), so they cannot be seen before committing to a policy; only the Dec-10 cutoff is unconditional (`observe-views.ts:2180-2208`).

**Fix:** Update design prose to the calibrated days and add a static `RMA_INSURANCE_DEADLINES` entry to `namedDeadlines`/`get_insurance_status` so an unenrolled agent can see all four deadlines before committing.

- **Positive regression:** `get_observation` before enrollment shows all four RMA deadlines with `daysUntil`.
- **Negative regression:** current observation before enrollment shows only the Dec-10 cutoff.

---

## IA-11 — Medium — Caller-controlled `yearIndex` creates hidden claim-year state

**Stages:** 6, 7.

`report_crop_loss` (`:172-174`) and `appeal_insurance_denial` (`:395-397`) accept a caller `yearIndex` and use it to write/query `claimYearIndex` (`insurance-engine.ts:612`) while the emitted notice uses `state.clock.yearIndex` (`insurance.ts:231`). A mismatch makes the claim unpayable at year-end (`cropClaimReadiness:644-649`) or lets an appeal query a different year, with no readout of the discrepancy beyond the result data.

**Fix:** Derive `yearIndex` solely from `state.clock.yearIndex` in both handlers and echo any caller value in `ignoredArgs`; add an invariant in `assertInsuranceState` that `claimYearIndex` is never in the future relative to the notice.

- **Positive regression:** a request with `yearIndex: state.clock.yearIndex + 1` uses the current year and reports the ignored argument.
- **Negative regression:** current code persists a future claim year that silently fails settlement.

---

## IA-12 — Low — No insurance-specific invariant validator

**Stages:** 1, 10, 13.

`assertStateInvariants` (`engine/state/invariants.ts:89-149`) composes many domain validators but none for `insurance.policies`, claim fields, `settledYear`/`settledCents`, adjuster hold, or PP scheduled-item amounts. Corruption such as `settledCents > 0` with `claimNoticeMet === false`, or an indemnity larger than the covered loss, is not detected.

**Fix:** Add `assertInsuranceState` under `src/farmbench/engine/state/` and compose it in `assertStateInvariants`, checking unique policy ids, non-negative whole-cent premium/settled amounts, `claimReportedDay >= claimLossDay`, `adjusterHoldUntilDay` consistency, and `settledYear` monotonicity.

- **Positive regression:** injected state with `settledCents > 0` but no timely claim is rejected with an insurance-attributed TypeError.
- **Negative regression:** current hub accepts that state as long as notices/ledger are structurally unique and balanced.

---

## IA-15 — Medium — `insufficient_evidence` appeal outcome is unreachable through the public tool

**Stages:** 7, 13.

`insuranceAppealDecision` implements `insufficient_evidence` (`engine/insurance-engine.ts:359-366`), but the handler passes `evidenceComplete: policy.claimDocumentsComplete === true` (`tools/registry/insurance.ts:430`). A claim can only be reported when documents are complete (`:181-197`), which sets that field to true (`insurance-engine.ts:609`), and a denial requires a reported claim (`insurance-engine.ts:492-495`). Thus the false branch cannot occur through the dispatcher; `not_denied` is also unreachable because `denied: true` is hard-coded (`:427`).

**Fix:** Once IA-04 emits authoritative denial records, derive `evidenceComplete` from a fresh evidence assessment at appeal time (including newly filed evidence) and allow `denied:false` for non-denial records; cover all four reasons with tool-level regressions.

- **Positive regression:** appeal with no filed evidence → `insufficient_evidence`; after filing evidence → `accepted`; a non-denial record → `not_denied`.
- **Negative regression:** current tool can only produce `late`/`accepted` (and in practice neither, per IA-04).

---

## IA-16 — Medium — Second-year coverage does not require renewal

**Stages:** 12.

`policyActive(renewalDay, currentDay, reEnrolledDay)` (`engine/non-crop-insurance.ts:144-155`) ignores `yearIndex`; after the day counter resets in year N+1, `currentDay <= renewalDay` is true again even if the policy lapsed in year N. Crop policies have no expiry at all: `reportCropLossNotice` only blocks a re-report when `settledYear === yearIndex` (`insurance-engine.ts:599-601`), so the same policy stays usable in later years once the year changes.

**Fix:** Add `yearIndex` to `policyActive` (and to `nonCropReEnrolledDay` markers) so a policy is only active in its enrolled/renewed crop year; require an explicit crop `renew_insurance` entry to advance `coverageYearIndex`; keep the per-year premium marker as the renewal proof.

- **Positive regression:** day 1 of year 2 with a year-1 lapsed non-crop policy → claim denied with `policy lapsed; re-enrol before claiming`; `renew_non_crop_policy` restores it.
- **Negative regression:** current code treats the lapsed policy as active on day 1 of year 2 without any renewal call.
