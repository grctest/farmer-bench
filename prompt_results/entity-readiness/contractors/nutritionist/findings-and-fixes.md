# Findings and fixes - `nutritionist`

Fixed audit parameters: seed `farmbench-audit-nutritionist-01` · ruleset `realism_v1` ·
canonical `standard` opening · 365-day horizon. Source-only audit: no test suite, check
chain, live model provider or dispatcher probe was run. Each finding carries an exact
file/symbol fix and one positive and one negative regression scenario.

Counts: **1 Critical, 3 High, 6 Medium, 8 Low** (18 total).

---

## Critical

### NUT-C1 - `apply_advice` guard branches return unregistered result codes, so the dispatcher reports a harness error (Critical)

- **Evidence (source-verified):** `src/farmbench/engine/consultation.ts#applyNutritionistAdvice`
  returns `code: 'SECOND_OPINION_REQUIRED'` at line 884 (conflicted reply without a cleared
  second opinion) and `code: 'COPPER_RISK'` at line 944 (cattle mineral selected for a sheep
  herd). Neither literal exists in `src/farmbench/tools/tool-codes.ts`
  (`TOOL_RESULT_CODES`, `DOMAIN_REJECTION_CODES`, `CANONICAL_TOOL_ERROR_CODES`). The
  dispatcher checks `isKnownToolCode(result.code)` and, on failure, pushes a harness error
  and returns `HARNESS_ERROR` with `harness: true`
  (`src/farmbench/runner/dispatcher.ts` lines 1575-1588; `requireToolResultCode` at
  `src/farmbench/tools/tool-codes.ts` lines 971-976).
- **Why it matters:** the nutritionist has `conflict: true`, so the conflict branch is the
  normal path for every applied reply until a second opinion clears. The copper branch is
  the safety refusal. Both are legitimate agent actions, but they are recorded as
  programming faults (`session.harnessErrors`), which feeds attempt scoring and can fail an
  attempt. The dispatcher's `HARNESS_ERROR` payload also replaces the handler data, so the
  `enablingTool: 'manage_consultation action=resolve_second_opinion'` hint is lost. The web
  client already carries player-facing labels for both codes
  (`src/_astro/src/game/language.ts:153-155`), so they are expected on the wire; the
  committed tests call `applyNutritionistAdvice` directly
  (`tests/unit/entity-readiness/contractors-nutritionist.test.ts` lines 209-222) and so
  never cross the dispatcher's code validation.
- **Exact fix:** register `SECOND_OPINION_REQUIRED` and `COPPER_RISK` in
  `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES` and in
  `#DOMAIN_REJECTION_CODES` (or return an already-registered code such as
  `PRECONDITION_FAILED` with a structured `reason`). Keep the guard semantics and the
  original state unchanged.
- **Positive regression scenario:** through the runner dispatcher, apply a conflicted
  nutrition reply without a second opinion; expect `ok:false`, `status:'rejected'`,
  `code:'SECOND_OPINION_REQUIRED'`, no entry in `session.harnessErrors`, and byte-identical
  farm state.
- **Negative regression scenario:** a non-conflicted specialist reply (for example a
  lawyer contract reply) still resolves and applies without requiring a second opinion;
  and a safe dairy nutrition reply still applies with `code:'OK'`.

---

## High

### NUT-H1 - A nutrition reply advertises crop tools as its next step, never the ration/feed action (High)

- **Evidence (source-verified):** `src/farmbench/engine/consultation.ts#consultEnablingTool`
  (lines 1186-1199) special-cases only `topic === 'health'`; for every other topic it maps
  `treat -> 'spray_field'`, `change_plan -> 'record_crop_plan'`,
  `investigate -> 'scout_field'`, `seek_second_opinion -> resolve_second_opinion` and
  `no_action -> 'none'`. `consultationAlerts` uses that mapping on the resolved-advice alert
  (line 1488), and `manage_consultation action=status` publishes it per request
  (`src/farmbench/tools/registry/consultation.ts` line 264). The `apply_advice` action that
  actually consumes a nutrition reply is never named.
- **Why it matters:** a text-only agent follows the advertised enabling tool. For a
  nutrition reply it is told to spray a field, record a crop plan or scout a field - none of
  which can consume the advice - so the paid reply is likely to expire unused (`STALE_ADVICE_DAYS`
  = 90). This is the exact "observation names the concrete next feed action" requirement
  failing.
- **Exact fix:** in `consultEnablingTool`, branch on `request.topic === 'nutrition'`:
  `treat`/`change_plan -> 'manage_consultation action=apply_advice'`,
  `investigate -> 'manage_livestock action=supplement_minerals'` (or the feed-test tool),
  `seek_second_opinion -> 'manage_consultation action=resolve_second_opinion'`,
  `no_action -> 'none'`; keep the crop mapping for the agronomist.
- **Positive regression scenario:** a resolved nutritionist reply's alert and status row
  report `enablingTool` containing `apply_advice` (and no crop tool).
- **Negative regression scenario:** a resolved agronomist crop reply still reports its
  crop tool, and a pending nutrition request still reports `manage_consultation action=status`.

### NUT-H2 - The applied ration can never be a complete dairy ration and bypasses the feed tool's completeness, hazard and transition gates (High)

- **Evidence (source-verified):** `applyNutritionistAdvice` picks the herd as
  `dairy_cow` if present else the first herd (lines 895-897), takes at most two
  non-mineral feed lots plus one mineral lot (lines 924-927), writes those product ids as
  `feedLot.components` (lines 1015-1045) and stamps `lastRationChangeYearIndex/Day` to today.
  `SPECIES_RATIONS.dairy_cow` requires all four of `hay`, `silage`, `cattle-grain`,
  `mineral-mix` (or a mixed TMR) in `src/farmbench/engine/livestock-ration.ts` lines 84-97;
  `evaluateRation` returns at most `0.75` for a partially fed dairy herd (lines 240-280).
  With at most three lots the apply path can never reach four components. The normal feed
  tool refuses an incomplete ration with `RATION_INCOMPLETE` and checks the feed hazard
  (`src/farmbench/tools/livestock/registry-livestock.ts` lines 640-754); the apply path
  calls neither. `rationSwitchPenalty` then charges 0.6 health/day for seven days after the
  stamped abrupt change (`src/farmbench/engine/livestock-ration.ts` lines 437-456;
  `src/farmbench/engine/livestock-husbandry.ts` lines 278-371).
- **Why it matters:** the paid "ration change" can only lower or leave flat a dairy herd's
  output multiplier (<= 0.75, versus 1 for a complete ration), adds an acidosis window,
  and may select feed lots the species cannot use. It is the one substantive effect of the
  12,000-cent consult.
- **Exact fix:** in `applyNutritionistAdvice`, accept a herd id, build the component set
  from the species' required components (or evaluate completeness and refuse/price it as
  the feed tool does), run `assessFeedHazard`/`evaluateRation` before mutating, and carry a
  transition window instead of stamping an abrupt switch.
- **Positive regression scenario:** a dairy apply with only grain and mineral returns
  `RATION_INCOMPLETE` (or an equivalent priced haircut) and leaves the herd and inventory
  unchanged; a dairy apply with all four lots produces `outputMultiplier: 1`.
- **Negative regression scenario:** a sheep apply with `hay` plus `sheep-mineral` succeeds,
  does not stamp an acidosis window, and leaves cattle mineral untouched.

### NUT-H3 - A conflicted nutritionist reply still advertises a confident product action; conflict never drives `seek_second_opinion` (High)

- **Evidence (source-verified):** `advanceConsultationNight` sets `conflictNoted` for any
  conflicted specialist (line 705) but forces `seek_second_opinion` only when
  `specialist.conflict && request.topic === 'crop'` (lines 694-700). A nutrition reply from
  the conflicted nutritionist can therefore carry `suggestion: 'treat'` or `'change_plan'`
  with high confidence. The committed NUT-002 positive test encodes exactly this
  (`expect(reply?.suggestion).not.toBe('seek_second_opinion')`).
- **Why it matters:** every consumer of `suggestion` except `apply_advice` - alerts, status,
  text prompts, any future gate - sees a confident product recommendation from a
  self-declared conflicted specialist. Only the apply handler enforces the conflict hold,
  and that branch currently crashes as a harness error (NUT-C1).
- **Exact fix:** in `advanceConsultationNight`, extend the conflict override to
  `request.topic === 'nutrition'` (or annotate the suggestion as conflict-held and force
  `seek_second_opinion` whenever `specialist.conflict`).
- **Positive regression scenario:** a high-confidence conflicted nutritionist reply has
  `suggestion === 'seek_second_opinion'` and `conflictNoted === true`.
- **Negative regression scenario:** an unconflicted specialist's high-confidence reply is
  unchanged, and a low-confidence reply still maps to `seek_second_opinion`.

---

## Medium

### NUT-M1 - `apply_advice` clears mineral-deficiency flags without adding mineral supply (Medium)

- **Evidence (source-verified):** `applyNutritionistAdvice` sets
  `minerals.lastSupplemented…` and `deficiencyFlags: []` for any plan-changing reply
  (lines 1037-1042). It never increments `minerals.inventoryKg`; if no mineral lot exists,
  `copperChecked` stays false and the method still clears the flags. The normal
  `supplement_minerals` path instead calls `supplementMinerals`, which adds
  `inventoryKg`, and clears at most the one flag the balancing dose permits
  (`src/farmbench/tools/livestock/registry-livestock-followups.ts` lines 747-763;
  `src/farmbench/engine/livestock-nutrition.ts#supplementMinerals` lines 238-269).
  Deficiency flags remove health each Night (`src/farmbench/engine/livestock-tick-helpers.ts`
  lines 303-309).
- **Why it matters:** a paid reply can erase a deficiency penalty without supplying the
  mineral; the persisted state then disagrees with the physical reserve.
- **Exact fix:** in `applyNutritionistAdvice`, route through `supplementMinerals` with a
  real mineral quantity (or clear only flags covered by the selected mineral) and never
  clear flags when no mineral lot was applied.
- **Positive regression scenario:** an apply with no mineral lot leaves
  `deficiencyFlags` unchanged; an apply with `sheep-mineral` raises
  `minerals.inventoryKg` and clears only the balancing-permitted flag.
- **Negative regression scenario:** a herd with no flags and a complete ration is
  byte-identical apart from the idempotency stamp.

### NUT-M2 - `apply_advice` ignores advice expiry (Medium)

- **Evidence (source-verified):** `applyNutritionistAdvice` never calls
  `consultationIsFresh`, although every record carries `expiresYearIndex`/`expiresDay`
  and `STALE_ADVICE_DAYS` is 90. `ADVICE_EXPIRED` is already a registered tool code and is
  used by the union-rep gate; the nutrition path does not use it.
- **Why it matters:** a 90-day-old (or cross-year) reply still mutates the ration, so an
  agent can bank advice long past the decision it was bought for.
- **Exact fix:** in `applyNutritionistAdvice`, reject a stale record with
  `code:'ADVICE_EXPIRED'` and an enabling tool for rebooking.
- **Positive regression scenario:** a reply older than 90 days returns `ADVICE_EXPIRED`
  and leaves state unchanged.
- **Negative regression scenario:** a fresh reply applies normally.

### NUT-M3 - The second-opinion check always clears and costs nothing (Medium)

- **Evidence (source-verified):** `resolveSecondOpinion` without a `secondId` draws from
  the `extension_bulletin` source: accuracy 0.78, bias 0.02, noise `(draw-0.5)*0.1`
  (`src/farmbench/engine/info-network.ts` lines 62-71; `consultation.ts` lines 1144-1166).
  Confidence is therefore 0.71-0.81, always >= 0.6, and `sellsRecommendation` is false, so
  `cleared` is always true. No fee is charged (`costCents: 0`).
- **Why it matters:** the conflict gate that protects a 12,000-cent purchase is a
  one-call formality; the "verification" cannot fail and is free.
- **Exact fix:** in `resolveSecondOpinion`, require a paid second consult (`secondId`) for
  a cleared opinion, or price/seed the extension opinion so it can legitimately fail.
- **Positive regression scenario:** a conflicted nutrition reply cannot be cleared by a
  free single-source opinion (either it returns `cleared:false` or a fee is posted).
- **Negative regression scenario:** a reconciled opinion from two paid replies still
  clears when both are actionable.

### NUT-M4 - A failed `secondId` reconciliation permanently locks the consult (Medium)

- **Evidence (source-verified):** `resolveSecondOpinion` refuses once
  `target.secondOpinion !== undefined` (lines 1096-1102) but the `secondId` branch persists
  `secondOpinion` even when `cleared` is false (lines 1105-1143). `applyNutritionistAdvice`
  then refuses forever on `conflictOfInterest && secondOpinion?.cleared !== true`, and no
  tool can remove or replace the persisted opinion.
- **Why it matters:** choosing a weak second reply burns the 12,000-cent consult with no
  recovery except paying again.
- **Exact fix:** in `resolveSecondOpinion`, do not persist an uncleared opinion (return a
  rejection), or allow re-resolution when the existing opinion is not cleared.
- **Positive regression scenario:** a `secondId` whose reply is not actionable returns a
  rejection and the target remains resolvable.
- **Negative regression scenario:** a cleared opinion is still write-once and blocks a
  second write.

### NUT-M5 - `apply_advice` consumes non-actionable replies with no effect and no feed test (Medium)

- **Evidence (source-verified):** for `investigate`, `no_action` or
  `seek_second_opinion`, `planChange` is false, so `applyNutritionistAdvice` only stamps
  `adviceApplied: true` and returns `rationId: null` (lines 955-976). The `investigate`
  branch performs no feed test and mutates no herd state.
- **Why it matters:** the action named "apply_advice" reports success without applying
  anything, and an `investigate` recommendation has no engine consequence at all.
- **Exact fix:** only stamp `adviceApplied` when a state action occurred; for
  `investigate`, route to a real feed/mineral test or return an enabling tool and leave the
  reply consumable.
- **Positive regression scenario:** applying an `investigate` reply returns an enabling
  tool and `adviceApplied` stays false.
- **Negative regression scenario:** applying a `change_plan` reply consumes it once and a
  repeat is `PRECONDITION_FAILED`.

### NUT-M6 - Nutritionist standing is persisted and reported but economically inert (Medium)

- **Evidence (source-verified):** `COUNTERPARTY.nutritionist` exists
  (`src/farmbench/engine/reputation.ts` line 31), booking applies `+1`, a reply applies
  `±1` and cancellation `-1`; `nutritionistConsultStanding` publishes the score, band and
  multipliers (`consultation.ts` lines 1657-1668) and the status tool reads it. But the
  nutritionist fee is not multiplied (`feeMultiplier` is only applied to the vet,
  line 465-470), reply confidence does not read nutritionist terms, and no other caller
  consumes the score.
- **Why it matters:** standing is a write-only counter that the readout implies has
  consequences; only the vet's standing actually prices anything.
- **Exact fix:** in `requestConsultation`/`advanceConsultationNight`, apply the
  nutritionist's `reputationServiceFeeMultiplier`/`reputationTermsMultiplier` (or remove
  the misleading multipliers from the readout).
- **Positive regression scenario:** a high-standing nutritionist books at a lower fee or
  a higher confidence than a low-standing one.
- **Negative regression scenario:** neutral standing (50) leaves the fee at exactly
  12,000 cents and the confidence formula unchanged.

---

## Low

### NUT-L1 - A `nutrition` consult is accepted with no livestock (Low)

- **Evidence (source-verified):** `requestConsultation` rejects a `health` topic with no
  livestock (lines 399-411) but not a `nutrition` topic, even though the nutrition reply can
  only be applied to a herd.
- **Fix:** in `requestConsultation`, require livestock for the `nutrition` topic as well
  (or return an explicit "reply will have no herd" warning).
- **Positive regression scenario:** a no-livestock nutrition request is rejected without
  charge.
- **Negative regression scenario:** a farm with one herd books normally.

### NUT-L2 - The `request_consultation` alias requires a redundant `action`/`verb` (Low)

- **Evidence (source-verified):** the alias copies the canonical schema
  (`src/farmbench/tools/registry/consultation.ts` lines 427-444), whose first `allOf`
  branch requires `action` or `verb`; the alias `invoke` then forces `action: 'request'`.
  A natural alias call with only `specialistId`/`topic`/`brief` fails boundary validation.
- **Fix:** give the alias its own schema with the request-only required alternatives and
  no action-verb requirement.
- **Positive regression scenario:** `request_consultation` with only specialist, topic and
  brief validates and books.
- **Negative regression scenario:** a bad topic is still rejected.

### NUT-L3 - No conditional required ids for `apply_advice`, `cancel` and `resolve_second_opinion` (Low)

- **Evidence (source-verified):** `CONDITIONAL_REQUIRED_TOOL_ARGS` only covers
  `manage_consultation action=request` (`src/farmbench/tools/registry.ts` lines 625-634);
  the other actions accept empty ids and fail later with `NOT_FOUND`/`PRECONDITION_FAILED`.
- **Fix:** declare `consultationId`/`id` groups for `apply_advice`, `cancel` and
  `resolve_second_opinion`.
- **Positive regression scenario:** `apply_advice` without an id fails at the boundary with
  a named path.
- **Negative regression scenario:** `request` validation is unchanged.

### NUT-L4 - Expired nutrition replies have no `expired` alert state (Low)

- **Evidence (source-verified):** `consultationAlerts` only emits the `expired` state for
  `union_rep`/`labour` (lines 1501-1519); an expired nutrition reply silently disappears
  from alerts and remains only in the status list.
- **Fix:** include every specialist in the expired-alert branch, or emit a generic
  `CONSULT_REPLY_EXPIRED` with the rebooking tool.
- **Positive regression scenario:** a nutrition reply past expiry yields an `expired` alert
  naming `manage_consultation action=request`.
- **Negative regression scenario:** a fresh reply still yields the `ready` alert.

### NUT-L5 - `assertConsultationState` does not validate the reply/advice seams (Low)

- **Evidence (source-verified):** `src/farmbench/engine/state/invariants-extra.ts`
  lines 1565-1648 validate ids, fee, brief quality, conflict, dates and the suggestion
  vocabulary, but not `adviceApplied`/`conflictNoted` booleans, the `secondOpinion`
  shape, or expiry day ordering within the arrival year. NUT-007 only forges cost,
  brief quality, conflict and arrival year.
- **Fix:** add boolean checks for `adviceApplied`/`conflictNoted`, a shape check for
  `secondOpinion`, and a same-year expiry-day ordering check.
- **Positive regression scenario:** forging `adviceApplied: 'yes'` throws
  `consultation record is invalid`.
- **Negative regression scenario:** a legitimate applied and second-opinioned record
  passes.

### NUT-L6 - Copper assessment checks 1 kg while the applied take can be 8 kg per lot (Low)

- **Evidence (source-verified):** the apply loop assesses `Math.min(1, lot.quantity)`
  (`consultation.ts` line 937) while the take per lot is
  `Math.min(takeKg, floor(lot.quantity))` with `takeKg` up to 8 (line 978-983). The
  species-mismatch `poisoned` boolean does not depend on dose, but the reported severity
  and dose are understated for a larger take.
- **Fix:** assess the actual `take` per lot, or refuse any mineral take above the assessed
  quantity.
- **Positive regression scenario:** a 7 kg sheep-mineral take reports the 7 kg dose.
- **Negative regression scenario:** a safe species/product pair stays clean at any take.

### NUT-L7 - Brief quality is graded on text that is not stored (Low)

- **Evidence (source-verified):** `briefQuality` uses `trimmed.length` (line 497) while
  the record stores `trimmed.slice(0, 500)` (line 511), so a 5,000-character brief earns
  the maximum quality on text the reply record does not retain.
- **Fix:** grade `trimmed.slice(0, 500).length`.
- **Positive regression scenario:** 500- and 5,000-character briefs get equal quality.
- **Negative regression scenario:** a 12-character brief still scores below a 200-character one.

### NUT-L8 - The committed NUT-008 assertion cannot hold against current source (Low)

- **Evidence (source-verified + committed-artifact):**
  `tests/unit/entity-readiness/contractors-nutritionist.test.ts` line 425 asserts
  `findTool('request_consultation')` is identity-equal (`toBe`) to
  `findTool('manage_consultation')`. Current `findTool`
  (`src/farmbench/tools/registry.ts` lines 1001-1006) returns the distinct alias descriptor
  from `ALIAS_TOOL_BY_NAME` for the alias name, and the canonical entry for the canonical
  name; they are different objects. Either the test or the alias design is stale.
- **Fix:** reconcile in source: either have `findTool` resolve aliases to the canonical
  definition (keeping the name map separate) or change the committed assertion to compare
  resolution (`resolveToolName`) rather than object identity.
- **Positive regression scenario:** the reconciliation test passes while
  `resolveToolName('request_consultation') === 'manage_consultation'`.
- **Negative regression scenario:** `findTool('request_consultation')` still invokes the
  same handler and books a consult.

---

## Non-findings checked and passed

- `SPECIALISTS.nutritionist` profile is exactly 12,000 cents, 2-day lag, 0.82 accuracy,
  0.10 bias, `conflict: true`, `nutrition` topic.
- `MAX_CONSULTATIONS` 24, `MAX_CONSULTS_PER_SPECIALIST` 6 and `MIN_BRIEF_CHARS` 12 are
  enforced before any charge; the brief-quality formula is `clamp(0.6 + len/200, 0.5, 1)`.
- The fee posts once to `professional_fees`/`cash`; the reply posts nothing.
- The reply is drawn only on the isolated `consult.reliability` stream and only at or
  after the arrival day; the suggestion is a member of the five-value set.
- The reply does not itself change feed, FCR or herd state; the ration change requires an
  explicit `apply_advice` call.
- `assessCopperRisk` is a real species/product/dose model and gates the applied mineral.
- The feed-reserve value moved by the ration application is counted in NAV (inventory
  bucket), so the transfer itself is NAV-neutral.
- Cancellation refunds before arrival and forfeits after arrival, with balanced postings.
