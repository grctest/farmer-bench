# Findings and fixes

Re-derived on 2026-12-28 from the current `src/` and `lat.md/` tree for
`prompts/plan-prompt/contractors-11-crop-consultant-agronomist.md`.
Evidence class for every finding below: **source-verified**. No runtime probe
was run.

Severity ladder: **Critical** (core-loop blocker, state corruption, harness
crash or money mint) · **High** (advertised capability dead, materially
misleading, economically exploitable, major compliance gap) · **Medium**
(partial mechanic, hidden state or material agent friction) · **Low** (localized
schema/document/helper drift).

| ID | Severity | Status | Finding | Evidence |
|---|---|---|---|---|
| AGRO-01 | Medium | open | After `resolve_second_opinion` clears, `consultEnablingTool` and the `consult:<id>:advice` alert still name `resolve_second_opinion` (which then fails `PRECONDITION_FAILED`) and still report `suggestion: seek_second_opinion` | source-verified |
| AGRO-02 | Medium | open | `resolveSecondOpinion` draws on the `extension_bulletin` source (0¢, 3-day lag, 0.25 owner-hours) but charges neither lag nor owner hours, and re-rolls the confidence draw daily until cleared | source-verified |
| AGRO-03 | Low | open | `cropConsultantStanding().price`/`.terms` are published but never applied to the 15,000¢ fee; `COUNTERPARTY.cropConsultant` is written but never read | source-verified |
| AGRO-04 | Low | open | The conflict rewrite makes fresh agronomist `treat`/`change_plan` replies unreachable, leaving the `treat→spray_field` / `change_plan→record_crop_plan` hints and the `conflictHold` spray branch reachable only from legacy/synthetic records | source-verified |
| AGRO-05 | Low | open | The crop-consult spray hold is farm-wide, not field-scoped | source-verified |
| AGRO-06 | Low | open | The 90-day duplicate-brief window blocks a paid re-ask of the identical brief after a reply is used, stale, or second-opinion-advised | source-verified |
| AGRO-07 | Low | open | Entity-readiness test `AGRO-006` asserts alias object identity with the canonical tool; current source returns a distinct alias entry (test drift) | source-verified |

Previously reported items re-checked in current source and **not** re-reported as
open: `S-02` (`cancelConsultation` applies -1 for both `agronomist` and
`crop_consultant`, mirroring the request-side +1) is resolved. The
post-remediation notes that `S-01` (alias-only schema), `S-03` (ready alerts) and
`AGR-05` (conflict must force a second opinion) remain open do **not** match
current source: a provider-visible `request_consultation` alias schema exists
(`consultationAliasToolEntries`), `consultationAlerts` emits ready-advice alerts
and `CONSULT_REPLY_READY` notices, and `advanceConsultationNight` rewrites a
conflicted confident `treat`/`change_plan` to `seek_second_opinion`.

---

## AGRO-01 (Medium) — A cleared second opinion leaves a dead-end next-tool hint

**Where:** `src/farmbench/engine/consultation.ts#consultEnablingTool` (and
`#consultationAlerts`).

**What current source does:** `consultEnablingTool(request)` matches only on
`request.topic` and `request.suggestion`. A conflicted agronomist reply is
stored with `suggestion: 'seek_second_opinion'`. After
`manage_consultation action=resolve_second_opinion` sets
`secondOpinion.cleared = true`, the record's `suggestion` is unchanged, so:

- `consultEnablingTool` still returns
  `manage_consultation action=resolve_second_opinion`;
- the `consult:<id>:advice` alert still says the consult "advises
  seek_second_opinion" and names that tool;
- `consultationAlerts`' `secondOpinion` object does include `cleared: true`, but
  no alert message or enabling tool consumes it.

Calling the named tool again returns `PRECONDITION_FAILED` ("a cleared opinion
is final": `target.secondOpinion?.cleared === true`). The spray gate
(`sprayThresholdBlock`) does clear correctly, so the agent can act, but the
observation-driven next step is a dead end.

**Exact fix:** in `consultEnablingTool`, before the `match(request.suggestion)`
for the crop branch, handle `request.secondOpinion?.cleared === true`:
return `spray_field` for `topic === 'crop'` (the advice's actionable target) or
`manage_consultation action=status` when the original suggestion was not
`treat`/`change_plan`. In `consultationAlerts`, when
`request.secondOpinion?.cleared === true`, emit the advice message as
"verification cleared; proceed with <enablingTool>" and set `enablingTool` to
the same value. Keep `suggestion` as the immutable draw (do not rewrite history);
let the alert/readout derive the resolved state from `secondOpinion`.

**Positive regression:** book a conflicted crop consult with a short brief,
advance Night to the reply, resolve the second opinion until `cleared === true`;
`consultationAlerts(state)` for the advice alert returns `enablingTool ===
'spray_field'` (callable) and a message that no longer instructs a second
opinion; `sprayThresholdBlock(scouted, fieldId)` is `null`.

**Negative regression:** with the same record and `secondOpinion` absent or
`cleared === false`, the alert still returns
`manage_consultation action=resolve_second_opinion`; and a cleared record still
refuses a redundant `resolve_second_opinion` with `PRECONDITION_FAILED`.

---

## AGRO-02 (Medium) — Free, instantaneous, re-rollable second opinion

**Where:** `src/farmbench/engine/consultation.ts#resolveSecondOpinion`.

**What current source does:** with no `secondId`, `resolveSecondOpinion` reads
`adviceSource('extension_bulletin')` (published `costCents: 0`, `lagDays: 3`,
`ownerHours: 0.25`, `accuracy: 0.78`, `bias: 0.02`) for its accuracy/bias, but:

- posts no ledger entry (free — arguably intended for a free bulletin);
- charges no owner hours through the advice-hour seam;
- completes immediately (no 3-day lag);
- draws `uniform(seed, 'consult.reliability', clock.day, 'second:'+id, 0)`.
  Because the key includes `clock.day` but not the request's resolution day, a
  failed clear (`confidence < 0.76`) can be retried on each subsequent day with
  a fresh draw until it passes. With `confidence = 0.76 + U[-0.05, 0.05]` and the
  clearance bar `max(0.6, 0.78 - 0.02) = 0.76`, each day's attempt clears with
  probability 0.5 and no cost is ever charged.

**Effect:** the conflicted agronomist's "second opinion" verification hold is
mechanically escapable at zero cost in ~2 farm days on average; it is not a
meaningful economic/attention cost.

**Exact fix:** (a) account for the second-opinion owner hours via the same
`adviceOwnerHoursToday`/`<16h` seam used by `get_advice` and refuse with
`NO_OPERATOR` when the day's owner hours are exhausted; (b) stamp an eligible
day (`arrival` + `extension_bulletin.lagDays`) before clearance becomes
effective, or route the free opinion through `get_advice`'s delivered
`PriceSignal`-style dated read; and (c) make a failed attempt deterministic for
the same request id and day (it already is) and require a new paid or timed
read before a re-roll rather than keying on `clock.day` alone.

**Positive regression:** after a `seek_second_opinion` reply, one
`resolve_second_opinion` charges the published owner hours (and respects the
lag); a second call on the same day cannot re-roll the draw.

**Negative regression:** an out-of-hours attempt returns `NO_OPERATOR` or a
specific refusal, no `secondOpinion` is written, and `sprayThresholdBlock` still
returns `BELOW_ACTION_THRESHOLD`.

---

## AGRO-03 (Low) — Published standing multipliers are inert; second standing key is write-only

**Where:** `src/farmbench/engine/consultation.ts#requestConsultation`,
`#cropConsultantStanding`; `src/farmbench/engine/reputation.ts#COUNTERPARTY`.

**What current source does:**

- `requestConsultation` sets `feeMultiplier = 1` for the agronomist, so the fee
  is always 15,000¢.
- `cropConsultantStanding(state)` returns
  `price: reputationPriceMultiplier(score)` (0.95..1.05) and
  `terms: reputationTermsMultiplier(score)` (0.90..1.10), which are published in
  `manage_consultation action=status` but never applied.
- `COUNTERPARTY.cropConsultant` is incremented/decremented on
  booking/reply/cancel but no reader exists (`cropConsultantStanding` reads
  `COUNTERPARTY.agronomist`).

**Exact fix:** pick one authority. Either (a) remove `price`/`terms` from
`cropConsultantStanding` (return `score`/`band` only) and document the agronomist
as fixed-fee; or (b) apply `reputationServiceFeeMultiplier(getReputationScore(state,
COUNTERPARTY.agronomist))` in `requestConsultation` and widen the
`assertConsultationState` fee check for `agronomist` to the ±5% band the vet and
nutritionist use. Also either read `COUNTERPARTY.cropConsultant` somewhere
(e.g. in an info-network readout) or drop the dual write and keep the single
`agronomist` key.

**Positive regression:** `manage_consultation action=status`'s
`cropConsultantStanding.price` equals the multiplier actually applied to the
next booking (or no `price` field is published at all).

**Negative regression:** a caller cannot change the fee by passing a score
(closed schema), and the invariant rejects a fee outside the allowed band.

---

## AGRO-04 (Low) — Confident `treat`/`change_plan` is unreachable for the conflicted agronomist

**Where:** `src/farmbench/engine/consultation.ts#advanceConsultationNight`;
`#consultEnablingTool`; `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock`.

**What current source does:** `CONFIDENT_CONSULT_SUGGESTIONS = ['treat',
'change_plan', 'investigate', 'no_action']`. For a conflicted crop/nutrition
specialist, the source converts any confident `treat` or `change_plan` into
`seek_second_opinion`. Since the only `crop` specialist is the conflicted
agronomist, a fresh crop reply can only be `investigate`, `no_action`, or
`seek_second_opinion`. Therefore:

- `consultEnablingTool`'s `treat → spray_field` and
  `change_plan → record_crop_plan` mappings are unreachable for fresh replies;
- `sprayThresholdBlock`'s `conflictHold` branch
  (`suggestion === 'treat' || 'change_plan'`) is only reachable from
  legacy/synthetic records or fixtures.

This matches the intended rule ("a conflicted or low-confidence answer should be
`seek_second_opinion`"), so it is a capability/documentation note rather than an
outright bug: the agronomist never positively recommends a spray, only
verification until cleared.

**Exact fix (pick one):** (a) keep the conflict rule and change the tool
description/`lat.md` to state the agronomist never emits `treat`/`change_plan`
for crop; on `secondOpinion.cleared`, surface the originally drawn actionable
intent (see AGRO-01); or (b) store the pre-rewrite suggestion on the record
(e.g. `recommendedSuggestion`) so `consultEnablingTool` can name `spray_field`
after clearance.

**Positive regression:** after a clear second opinion, the resolved record or
alert names `spray_field` and the gate passes.

**Negative regression:** with a fresh conflicted reply and no clear, the record
never presents a confident `treat`, and `spray_field` still returns
`BELOW_ACTION_THRESHOLD`.

---

## AGRO-05 (Low) — The consult-driven spray hold is farm-wide

**Where:** `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock`.

**What current source does:** the gate selects the latest fresh agronomist crop
consult across the whole state, regardless of which field the brief described.
A brief about field A's disease pressure therefore blocks a spray on field B,
and the rejection payload has no `consultId`/field connection.

**Exact fix:** keep the current record shape but include the recommended field
on the record where the brief names one (derive from the request or accept an
optional structured `fieldId` on `manage_consultation action=request`), and
filter `cropConsult` by `fieldId === undefined || fieldId === sprayedFieldId`.
Alternatively document the farm-wide scope in the tool description and alert
copy so the agent knows the hold is global.

**Positive regression:** a scoped consult on field A blocks spraying field A
but not field B; an unscoped consult holds both.

**Negative regression:** a caller-supplied `fieldId` on `spray_field` never
waives the hold, and a stale consult still does not block.

---

## AGRO-06 (Low) — Duplicate-brief window blocks a paid re-ask

**Where:** `src/farmbench/engine/consultation.ts#requestConsultation`
(`DUPLICATE_BRIEF_WINDOW_DAYS` = `STALE_ADVICE_DAYS` = 90).

**What current source does:** any request with the same `specialistId`, `topic`
and exact `brief` within 90 days of an earlier request returns
`DUPLICATE_CONSULT`, regardless of whether the earlier reply is resolved, stale
or consumed. A farmer who wants a fresh paid agronomist read after the first
reply must rephrase the brief; the agent is given no hint about the rule beyond
the duplicate error.

**Exact fix:** exempt records whose reply is stale, cancelled or already
`secondOpinion`-resolved from the duplicate-brief match; or include the reason
in the `DUPLICATE_CONSULT` payload (`existingId`, `windowDays`,
`retryDay`) so the agent can compute when it may re-ask or that it must
rephrase.

**Positive regression:** re-asking the identical brief after the first reply is
stale succeeds and charges once; within the window (fresh, unresolved) it still
returns `DUPLICATE_CONSULT` with the retry day.

**Negative regression:** the `requestKey` replay path still dedupes exactly, and
no duplicate booking creates two records.

---

## AGRO-07 (Low) — Test drift on the consultation alias

**Where:** `tests/unit/entity-readiness/contractors-crop-consultant-agronomist.test.ts`
(`AGRO-006 positive`).

**What current source does:** `findTool('request_consultation')` returns the
definition from `ALIAS_TOOL_BY_NAME` (built from `consultationAliasToolEntries`),
which is a distinct object from
`findTool('manage_consultation')`. The test asserts
`expect(alias).toBe(findTool('manage_consultation'))` — object identity, which no
longer holds after the provider-visible alias schema was added. Behaviourally
the alias still routes to the canonical `invoke` and delegates with
`action: 'request'` (verified by `tests/consultation-alias.test.ts`).

**Exact fix (test-only):** change the assertion to check routing
(`expect(alias).toBeDefined()` and invoke it, or
`expect(alias.action).toBe('request')` /
`expect(alias.invoke).toBeDefined()`), matching
`tests/consultation-alias.test.ts`.

**Positive regression:** `findTool('request_consultation')` books a consult and
produces the same ledger effect as `manage_consultation action=request`.

**Negative regression:** `listTools()` still does not contain a second canonical
entry named `request_consultation`, and `exportToolSchemas()` enumerates the
alias exactly once.

---

## Notes not counted as findings

- **Prompt-vs-code tool name:** the prompt's prose calls the fertilizer action
  `apply_fertilizer`; current source registers `fertilise_field` (`field-work.ts`
  order 16) and `create_operation_work_order` with `operation: 'fertilize'`.
  No agronomist advice gate touches fertilizer.
- **Documented lag difference:** `crop_consultant` info-source lag is 1 day
  while the specialist reply lag is 3 days. This is deliberate and documented in
  `lat.md/information-programs.md` (line 15) and covered by `AGRO-008`.
- **Second-opinion free source:** `extension_bulletin` is published at 0¢ by
  design; the finding (AGRO-02) is that the resolution path skips its lag and
  owner hours and re-rolls daily.

---

## Implementation status (post-remediation, 2026-12-31)

All seven findings were implemented at the root cause and verified
runtime-probed with targeted Bun tests. The audit evidence above is preserved
unchanged; this section records what changed.

| ID | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| AGRO-01 | Medium | Implemented and verified | `src/farmbench/engine/consultation.ts#consultEnablingTool` (optional `current`, cleared crop branch), `#consultationAlerts` (cleared alert message/enabling tool), `#secondOpinionClearedAt`; `src/farmbench/tools/registry/consultation.ts` (status uses `state.clock`) | `tests/unit/entity-readiness/contractors-crop-consultant-agronomist.test.ts` — `AGRO-001 positive` (cleared alert `enablingTool === 'spray_field'`, message "verification cleared", redundant resolve returns `PRECONDITION_FAILED`), `AGRO-01 negative` |
| AGRO-02 | Medium | Implemented and verified | `src/farmbench/engine/consultation.ts#resolveSecondOpinion` — charges `extension_bulletin.ownerHours` through `chargeAdviceHours`, refuses `NO_OPERATOR` at the 16h advice seam, stamps `eligibleYearIndex`/`eligibleDay` = resolve day + `source.lagDays`, keys the draw on the request (`requestedDay`) instead of `clock.day`; `#secondOpinionClearedAt` consumed by `sprayThresholdBlock` and `applyNutritionistAdvice`; invariants validate the new fields | `AGRO-001 positive` (eligible day = clock day + 3, spray hold clears only on eligible day), `AGRO-02 positive` (owner-hours +0.25, same confidence on later day), `AGRO-02 negative` (`NO_OPERATOR`, no record write, state unchanged); `tests/consultation-conflict.test.ts` updated and passing |
| AGRO-03 | Low | Implemented and verified | `src/farmbench/engine/consultation.ts#cropConsultantStanding` returns `{score, band}` only (inert `price`/`terms` removed); `src/farmbench/tools/registry/consultation.ts` description states the crop fee is fixed; `COUNTERPARTY.cropConsultant` confirmed read by `src/farmbench/engine/advisories.ts#advisorStandingReport` | `AGRO-03 positive` (status has no `price`/`terms`, fee stays 15,000¢, advisor standing score moves on booking) |
| AGRO-04 | Low | Implemented and verified | `src/farmbench/engine/consultation.ts#advanceConsultationNight` stores pre-rewrite `recommendedSuggestion` on conflicted `treat`/`change_plan` replies; `#consultEnablingTool` surfaces `spray_field`/`record_crop_plan`/`scout_field` per stored intent after clearance; `ConsultationRecord` + invariant validation; tool description documents the rewrite | `AGRO-04 positive` (confident conflicted reply retains `recommendedSuggestion`, cleared alert names matching tool), `AGRO-04 negative` (fresh conflicted reply never presents `treat`/`change_plan`) |
| AGRO-05 | Low | Implemented and verified | `src/farmbench/engine/consultation.ts#requestConsultation` accepts optional `fieldId`, persists it; `src/farmbench/tools/registry/consultation.ts` exposes `fieldId`/`field_id` on both schemas and status; `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock` filters `fieldId === undefined || fieldId === fieldId` and returns `consultId` | `AGRO-05 positive` (scoped field A holds only A, unscoped holds both), `AGRO-05 negative` (`fieldId` schema + persisted) |
| AGRO-06 | Low | Implemented and verified | `src/farmbench/engine/consultation.ts#requestConsultation` exempts `adviceApplied`/cleared second-opinion records and returns `existingId`, `windowDays`, `retryYearIndex`, `retryDay` in `DUPLICATE_CONSULT` | `AGRO-06 positive` (duplicate payload retry day, re-ask succeeds after window) |
| AGRO-07 | Low | Implemented and verified | `tests/unit/entity-readiness/contractors-crop-consultant-agronomist.test.ts` `AGRO-006 positive` now asserts alias name/action/invoke and behavioural booking instead of object identity | `AGRO-006 positive` passes; alias-amplification negative still passes |

### Intentional behaviour changes

- A free `extension_bulletin` second opinion is no longer instantaneous or
  re-rollable: it charges published owner hours, becomes effective after its
  3-day delivery lag, and its draw is keyed to the request rather than the
  clock day.
- `cropConsultantStanding` no longer publishes `price`/`terms` (the agronomist
  is fixed-fee); standing remains visible via `score`/`band`, and the
  `crop_consultant` reputation key is read by the information-network advisor
  standing report.
- A conflicted confident crop/nutrition reply keeps its pre-rewrite intent in
  `recommendedSuggestion`, used only to name the next enabling tool after
  clearance; `suggestion` remains the immutable persisted draw.
- The crop-consult spray hold accepts an optional `fieldId` scope; unscoped
  consults keep the previous farm-wide hold.
