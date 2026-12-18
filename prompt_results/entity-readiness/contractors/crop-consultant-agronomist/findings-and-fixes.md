# Findings and fixes - `agronomist` (Crop consultant)

Read-only audit. Every finding below is derived from current source; no test,
check chain, model provider or dispatcher probe was run. Severity: Critical
(core-loop blocker, state corruption, harness crash, money mint), High
(advertised capability dead, materially misleading, economically exploitable,
major compliance gap), Medium (partial mechanic, hidden state, material agent
friction), Low (localized schema/document/helper drift).

Summary: **0 Critical, 2 High, 4 Medium, 9 Low.**

---

## AGR-AUD-01 - Paid reply is not grounded in farm state (High)

**Evidence (source-verified).** `src/farmbench/engine/consultation.ts#advanceConsultationNight`
draws `uniform(seed,'consult.reliability',clock.day,`reply:${request.id}`,0)`
(lines 613-620) and derives confidence and suggestion from `SPECIALISTS`
constants plus `briefQuality` (621-641). No crop stand, stage, pest pressure,
scouting record, soil or weather value is read. `briefQuality` depends only on
`brief.trim().length` (497). `requestConsultation` never requires a crop or
field to exist (367-586), so a consult on day 1 - when the opening farm has no
crop stand - has the same suggestion distribution as one over a real outbreak.
`accuracy: 0.86` is therefore not accuracy against anything.

**Impact.** The specialist cannot diagnose, cannot distinguish a healthy
field from a diseased one, and cannot be trusted by a benchmark farmer. The
brief is a length tax, not a query.

**Fix.** In `src/farmbench/engine/consultation.ts#advanceConsultationNight`,
derive a bounded diagnosis input from persisted state (for example the selected
pest profile from `profileForCropState`, the latest fresh scouting pressure,
and the stand stage) and use it to weight the suggestion and confidence while
still publishing no hidden truth (the pattern already used by
`src/farmbench/engine/info-network.ts#adviceObservation`). Also refuse a
`crop` consult when no field carries a crop stand, in
`src/farmbench/engine/consultation.ts#requestConsultation`, with a specific
code and no charge.

**Positive regression.** Same seed and clock; two farms identical except one
has a fresh above-threshold scouting read and the other a below-threshold read.
The above-threshold reply must be able to produce `treat`/`seek_second_opinion`
while the below-threshold reply must never produce `treat`, and neither may
publish hidden pressure.

**Negative regression.** A brief that is long but unrelated to the field must
not score better than a short relevant one solely by length; a consult with no
crop stand is rejected before any ledger posting.

---

## AGR-AUD-02 - No positive causal channel; `treat`/`change_plan` unreachable (High)

**Evidence (source-verified).** In `advanceConsultationNight` lines 694-700,
any conflicted specialist's `crop` reply that is `treat` or `change_plan` is
rewritten to `seek_second_opinion`. The agronomist is always conflicted
(`SPECIALISTS.agronomist.conflict = true`, line 51) and can only be booked for
`crop` (`SPECIALIST_TOPICS`, 164; enforced 386-398), so a new agronomist record
can never carry `treat` or `change_plan`. The only consumer of the reply is
`src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock`
(220-255), which uses it to *hold* a spray; `consultEnablingTool`
(consultation.ts 1186-1199) only names tools. No branch anywhere treats a
consult as permission or as a yield/quality input. `resolve_second_opinion` is
free (`data: { costCents: 0 }`, 1175) and on the single-source path always
clears (extension bulletin confidence is 0.71-0.81, always >= 0.6, lines
1145-1165).

**Impact.** Booking strictly cannot help in expectation: it costs 15,000c and
either does nothing or imposes a random hold that is cleared for free. The
advertised treatment expertise is dead. This also contradicts the exported
`CONFIDENT_CONSULT_SUGGESTIONS` contract (187-192), which includes
`treat`/`change_plan` as reachable confident outcomes.

**Fix.** Give a cleared agronomist reply a positive, bounded consumer - for
example a scoped `spray_field` prerequisite waiver for the exact field/crop
the reply reviewed, or route a `change_plan` reply into
`src/farmbench/engine/crop-plan.ts#recordCropPlan` - or, if the specialist is
meant to be risk-only, remove `treat`/`change_plan` from the agronomist's
advertised outcomes and price the service accordingly. Primary symbol:
`src/farmbench/engine/consultation.ts#advanceConsultationNight` (694-700) and
`src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock`
(220-255).

**Positive regression.** A fresh agronomist `treat` reply that has been cleared
by a second opinion must enable one specific field action that is otherwise
blocked by a consult-specific condition - not by scouting, PHI/REI, stock or
resistance, which must still block.

**Negative regression.** No agronomist reply, cleared or not, may bypass a
missing scouting read, a PHI/REI block, a resistance limit or a missing
inventory lot; an uncleared `seek_second_opinion` keeps the spray hold.

---

## AGR-AUD-03 - `request_consultation` alias publishes the full multiplexer schema (Medium)

**Evidence (source-verified).** `src/farmbench/tools/registry/consultation.ts#consultationAliasToolEntries`
(427-444) spreads `canonicalConsultationTool` and overrides only name, action,
description and invoke; the handler forces `{...args, action:'request'}`
(436-441). The exported schema therefore admits `action:'cancel'`,
`action:'status'`, `secondId`, `consultationId`, `id`, etc. Because the
canonical `allOf` requires `action` or `verb` (87-99), the alias also demands a
redundant `action`/`verb` even though its name already fixes the action. The
committed test `tests/unit/entity-readiness/contractors-crop-consultant-agronomist.test.ts`
calls it with `action:'request'` (446-451).

**Impact.** A provider can validate a call that says "cancel" and receive a new
paid booking (when specialist/topic/brief are also present) or a confusing
`UNKNOWN_SPECIALIST`; the contract is materially misleading.

**Fix.** Give the alias its own request-only `inputSchema` in
`src/farmbench/tools/registry/consultation.ts#consultationAliasToolEntries`:
`specialistId/specialist_id`, `topic/subject`, `brief/question`, `requestKey/key`,
with the same `anyOf` pairs and no action/verb requirement; or delete the alias
and keep `manage_consultation` as the single name.

**Positive regression.** `request_consultation {specialistId:'agronomist',
topic:'crop', brief:'<12+ chars>'}` validates and books without `action`.

**Negative regression.** `request_consultation {action:'cancel', id:'CONSULT-0-1-0'}`
is rejected at the schema boundary and cannot book or cancel anything;
`manage_consultation action=cancel` still works.

---

## AGR-AUD-04 - Ready alert never reflects a cleared second opinion or applied advice (Medium)

**Evidence (source-verified).** `src/farmbench/engine/consultation.ts#consultationAlerts`
builds the advice alert from every resolved, fresh request (1481-1500) and the
message always says `advises <suggestion>; enabling tool <consultEnablingTool>`
(1492). It does not read `request.secondOpinion` or `request.adviceApplied`.
After `resolveSecondOpinion` succeeds, `suggestion` remains
`seek_second_opinion`, so the alert keeps advertising
`manage_consultation action=resolve_second_opinion`; a second call returns
`PRECONDITION_FAILED` (1096-1102).

**Impact.** The agent is pointed at a dead action and may spend rounds
retrying; the observation contradicts persisted state.

**Fix.** In `consultationAlerts`, when `secondOpinion?.cleared === true` or
`adviceApplied === true`, emit a consumed/cleared state (or suppress the
alert), and make `consultEnablingTool` accept the record's second-opinion
state so a cleared `seek_second_opinion` names the downstream action instead.

**Positive regression.** After a successful `resolve_second_opinion`, the
advice alert no longer names `resolve_second_opinion` (it names `spray_field`
or is suppressed as consumed).

**Negative regression.** An unresolved `seek_second_opinion` still names
`resolve_second_opinion`; a cleared record is not re-resolvable.

---

## AGR-AUD-05 - Published reply day is one day before the first readable day (Medium)

**Evidence (source-verified).** `requestConsultation` stamps
`arrival = addInfoDays({yearIndex, day}, lagDays)` (478-481) and the alert
publishes `arrivalDay` as the reply day (1446). `advanceConsultationNight` runs
only in the Night phase (`src/farmbench/engine/finance-system.ts` 184) and
resolves when `now >= arrival` (605-611). Night is the last non-interactive
phase (`src/farmbench/engine/clock.ts` 20-49, 100-131), so an agent acting in
the morning/afternoon/evening of the arrival day cannot read the suggestion; it
first appears on arrival day + 1. The pending alert during the arrival day
still says "reply pending ... use manage_consultation action=status".

**Impact.** The agent plans a decision for the stated day and finds no reply;
spray windows can be missed.

**Fix.** Either stamp `arrival` as the first readable day (`lagDays + 1`) or
publish an explicit `replyReadableDay` (and use it in
`ConsultationAlert` and the `CONSULT_REPLY_READY` message) in
`src/farmbench/engine/consultation.ts#requestConsultation` /
`#consultationAlerts`.

**Positive regression.** `status` on the published reply day returns a
non-null suggestion, or the alert publishes a readable day that equals the
first day a suggestion is visible.

**Negative regression.** The published lag stays 3 for the specialist catalog;
a booking one day before the horizon end is still rejected before charge.

---

## AGR-AUD-06 - Standing is advertised but never priced; duplicate write-only counterparty (Medium)

**Evidence (source-verified).** `src/farmbench/engine/consultation.ts#cropConsultantStanding`
(1671-1683) publishes `price` and `terms` from
`counterpartyReputationMultipliers(state, COUNTERPARTY.agronomist)`, but
`requestConsultation` applies `reputationServiceFeeMultiplier` only for the vet
(465-470) and sets `terms = 1` for everyone else (622). `COUNTERPARTY.cropConsultant`
(`src/farmbench/engine/reputation.ts` line 30) is adjusted on booking (566),
reply (772) and cancel (1625) but read nowhere else; the status readout reads
only `agronomist` (1677).

**Impact.** The agent is shown a price/terms multiplier that has no effect, and
one of two standing records can silently diverge. Standing farming (up to +12
per year) buys nothing.

**Fix.** Choose one: (a) apply the published agronomist standing multipliers to
the fee/terms/confidence exactly as the vet does, or (b) drop `price`/`terms`
from `cropConsultantStanding` and stop writing `COUNTERPARTY.cropConsultant`,
keeping one key. Primary symbols: `consultation.ts#requestConsultation`
(465-474), `#cropConsultantStanding` (1671-1683), `reputation.ts#COUNTERPARTY`.

**Positive regression.** With a high agronomist score the quoted/charged fee or the reply confidence changes by the published bounded multiplier and status shows the same number.

**Negative regression.** A caller still cannot pass a score or multiplier, and the fee never falls below the published floor or above the catalog fee for the no-standing case.

---

## AGR-AUD-07 - Information-source side has no correction path and a different lag (Low)

**Evidence (source-verified).** `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES`
sets `crop_consultant` lag 1 (line 78) while `SPECIALISTS.agronomist` lag is 3
(consultation.ts 48). `get_advice` has no second-opinion mechanism; the only
recovery is buying another source read or a subscription
(`info-subscriptions.ts` 32-85). The two surfaces' topics differ: the source
has market/weather/equipment topics (`market-advice.ts` 33-41; `info-advice.ts`
74-80) and no pest/disease topic.

**Impact.** The "same expert" duality is nominal for crop-health questions, and
a biased source read cannot be reconciled the way the specialist's can.

**Fix.** Document the two surfaces' distinct capability explicitly in the
`get_advice` description and `manage_consultation` description, or add the
specialist's second-opinion result as a fidelity input to the
`crop_consultant` source read in `src/farmbench/tools/registry/info-advice.ts`.

**Positive regression.** A crop-health question has exactly one documented
paid expert surface, and the description says which.
**Negative regression.** The price/bias/accuracy of both surfaces stay equal, and the sale cap stays 100 bps.

---

## AGR-AUD-08 - Dead consultation exports (Low)

**Evidence (source-verified).** `consultationsForYear`
(`src/farmbench/engine/consultation.ts` 302-309) has no caller - the status
readout filters inline (registry/consultation.ts 213-215) - and
`consultationAdviceFresh` (1232-1239) has no caller. The doc comment for
`consultationsForYear` claims it is the shared basis of booking and readouts.

**Impact.** Two "authorities" that nothing uses; the inline copy can drift from
the cap logic.

**Fix.** Use `consultationsForYear` in `manage_consultation action=status` and
the budget check, and use `consultationAdviceFresh` in the spray hold, or
delete both exports and their comments.

**Positive regression.** Status's `requestsUsed` equals the filtered array's length computed by the shared helper.
**Negative regression.** No behaviour change when no consult exists.

---

## AGR-AUD-09 - Enabling-tool hints are incomplete or unregistered (Low)

**Evidence (source-verified).** `consultEnablingTool`
(`src/farmbench/engine/consultation.ts` 1186-1199) maps `no_action` to the
string `'none'`, which is not a registered tool, and `treat` to `spray_field`
without the scouting prerequisite that `sprayThresholdBlock` enforces first
(`field-work-resistance.ts` 152-177). The alert's `enablingTool` is not
validated against the registry (only notices pass through
`noticeEnablingTool`, `observe-alerts.ts` 4501).

**Impact.** A text-only agent may call `none` (`UNKNOWN_TOOL`) or `spray_field`
(`ENABLING_TOOL_REQUIRED`/`SCOUT_REQUIRED`) and waste rounds.

**Fix.** In `consultEnablingTool`, return `undefined` for `no_action` (omit the
field) and `scout_field` (or `spray_field after scout_field`) for `treat`; in
`consultationAlerts`, only publish a hint that `enablingToolCoverageReport`
resolves.

**Positive regression.** Every consult alert's `enablingTool` resolves to a registered tool or is absent.
**Negative regression.** `seek_second_opinion` still names `manage_consultation action=resolve_second_opinion`.

---

## AGR-AUD-10 - Second opinion is free, deterministic and always clears (Low)

**Evidence (source-verified).** `resolveSecondOpinion`
(`src/farmbench/engine/consultation.ts` 1144-1166) draws the extension
bulletin's confidence as `0.78 - 0.02 + (draw-0.5)*0.1`, i.e. 0.71-0.81, and
sets `cleared = !sellsRecommendation && confidence >= 0.6` - always true.
`SECOND_OPINION_TOPICS` (1068-1077) registers all six specialists, but only
crop spray (`field-work-resistance.ts` 241) and nutritionist `apply_advice`
(consultation.ts 877-890) read `secondOpinion`.

**Impact.** The conflict-verification hold is a one-call formality; four
specialists' second opinions are stored and never used.

**Fix.** Either make the extension opinion capable of failing (use its published
accuracy/bias honestly, and keep the hold on failure) or require a real paid
second reply for clearance; remove `SECOND_OPINION_TOPICS` entries whose
specialists have no consumer.

**Positive regression.** A low extension draw leaves the spray hold in place, and a paid second reply with matching topic clears it.
**Negative regression.** A high-confidence second reply still clears; a caller cannot pass a `cleared` flag.

---

## AGR-AUD-11 - Alert type omits fields the runtime alert publishes (Low)

**Evidence (source-verified).** `ConsultationAlert`
(`src/farmbench/engine/consultation.ts` 1380-1419) declares
`specialistId`, `specialistLabel`, `topic`, `replyState`, `lifetimeUsed`,
`expiresDay` and `secondOpinion`; `AlertObservation`
(`src/farmbench/engine/observe.ts` 2005-2041) declares none of them. The
objects survive through the spread at `observe-views.ts` 5061, but typed
consumers cannot see them.

**Impact.** Schema drift between the published observation type and the JSON an agent receives.

**Fix.** Add the fields to `AlertObservation` (or project the alert explicitly
before the fan-in) in `observe.ts`/`observe-views.ts`.

**Positive regression.** A typed consumer can read `replyState` and `topic` from an observation alert.
**Negative regression.** No existing alert field changes or disappears.

---

## AGR-AUD-12 - Consultation invariant coverage gaps (Low)

**Evidence (source-verified).** `assertConsultationState`
(`src/farmbench/engine/state/invariants-extra.ts` 1565-1648) uses hand-copied id
lists (1018-1041) instead of the engine constants; it checks that `topic` is a
valid topic but not that it belongs to `SPECIALIST_TOPICS[specialistId]`; it
does not validate `secondOpinion`, `conflictNoted`, `adviceApplied`,
`taxDeliverables` or `requestKey`; and it checks `expiresYearIndex >=
arrivalYearIndex` but not `expiresDay` against `arrivalDay` when the year is
equal.

**Impact.** A crafted or migrated state can carry an agronomist/finance record that bypasses the crop conflict rewrite, a malformed second opinion, or an expiry before arrival; the hub accepts it.

**Fix.** Derive the lists from `SPECIALISTS`/`CONSULT_TOPICS`/`CONSULT_SUGGESTIONS`,
add `SPECIALIST_TOPICS[specialistId].includes(topic)`, validate the optional
reply fields, and compare expiry as an absolute day.

**Positive regression.** An agronomist record with `topic:'finance'` throws; a malformed `secondOpinion` throws.
**Negative regression.** A valid 24-record state at the per-specialist cap still passes.

---

## AGR-AUD-13 - Cross-year arrival is rejected even when the run continues (Low)

**Evidence (source-verified).** `requestConsultation`
(`consultation.ts` 482-494) rejects `arrival.yearIndex > clock.yearIndex` with
the reason "reply would fall outside the 365-day run horizon", but the engine
supports `yearIndex > 0` (multi-year clocks, `info-state.ts` 320-329) and has no
notion of the session's actual horizon. On day 363 of year 0 in a 2-year run,
the 3-day reply (year 1, day 1) is refused even though the run continues.

**Impact.** The last three days of every year silently lose booking, and the reason is only correct for a one-year attempt.

**Fix.** Pass the run horizon (or a `canArriveAfterYearBoundary` flag) into
`requestConsultation` from the dispatcher/session, or allow a cross-year arrival
when the run's `yearIndex` range includes it; keep the pre-charge rejection.

**Positive regression.** In a 2-year run, day 363 booking resolves on year 1 day 1.
**Negative regression.** In a 365-day run, day 364 booking is still rejected with no ledger posting.

---

## AGR-AUD-14 - Brief/retention bookkeeping edges (Low)

**Evidence (source-verified).** The record stores `brief: trimmed.slice(0, 500)`
(`consultation.ts` 511, 433) while `briefQuality` is computed from the full
length (497) and duplicate detection compares only the truncated text (429-440).
`requestKey` dedupe is checked against retained records only (416-427); pruning
(327-364) can retire a record and its key.

**Impact.** Two briefs that differ only after 500 characters count as duplicates; a pruned request key can be reused; the stored brief cannot reproduce the quality.

**Fix.** Compute quality from the stored brief (or store its length), and keep a bounded `seenRequestKeys` set independent of retention.

**Positive regression.** A 600-character brief and its first-500-character twin are still duplicates, and quality matches the stored brief.
**Negative regression.** Two clearly different briefs book two records.

---

## AGR-AUD-15 - Committed acceptance test asserts an identity the registry cannot satisfy (Low)

**Evidence (committed-artifact + source reasoning).**
`tests/unit/entity-readiness/contractors-crop-consultant-agronomist.test.ts`
lines 443-445 assert `expect(findTool('request_consultation')).toBe(findTool('manage_consultation'))`.
`src/farmbench/tools/registry.ts` builds the alias as a copied object
(`{...canonicalConsultationTool, name: 'request_consultation', ...}`,
consultation.ts 431-433) and `findTool` (1002-1006) returns that copy for the
alias, so `Object.is` cannot hold. The test was not run (no tests authorized).

**Impact.** A committed acceptance artifact contradicts current source; it is either stale or would fail, and readers may wrongly believe the alias is the same object.

**Fix.** In the test, assert behaviour and the alias authority
(`TOOL_NAME_ALIASES.request_consultation === 'manage_consultation'` and equal
handler output) rather than object identity; or make `findTool` return the
canonical definition for aliases if identity is genuinely intended.

**Positive regression.** Alias and canonical dispatch the same request and produce the same `OK` payload.
**Negative regression.** `listTools()` still contains `manage_consultation` exactly once and no `request_consultation`.
