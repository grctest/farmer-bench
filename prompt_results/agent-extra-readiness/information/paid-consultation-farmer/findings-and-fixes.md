# Findings and fixes — paid-consultation contract

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher/CLI probe that produced the observed result. Probe outputs are summarized in [README.md](README.md). No Critical finding: fee, latency, cap and closed vocabulary are all live on production paths. The failing guarantee is domain scope.

---

## F1 — High: no specialist↔topic scope, so paid replies are omniscient across the farm

**File/symbol:** `src/farmbench/engine/consultation.ts#requestConsultation:162-241` — lines 169-178 validate only `isSpecialistId`, `topic ∈ CONSULT_TOPICS`, and brief length; there is no specialist→allowed-topic map. `src/farmbench/engine/consultation.ts#advanceConsultationNight:273-288` computes `confidence = clamp(accuracy * briefQuality - bias + (draw-0.5)*0.2, 0.3, 1)` and picks the suggestion from a uniform draw; neither reads `request.topic`. `src/farmbench/engine/consultation.ts#SPECIALISTS:16-65` and `#CONSULT_TOPICS:83-92` publish the two vocabularies but never pair them.

**Live-caller chain:** `src/farmbench/tools/registry/consultation.ts:39` (`manage_consultation action=request`) → `requestConsultation`; `src/farmbench/engine/finance-system.ts#createFinanceSystem:120` → `advanceConsultationNight` on the Night-only finance pass (`finance-system.ts:85`), composed via `src/farmbench/engine/systems.ts:135,185` into `src/farmbench/engine/tick.ts#runTick`. The invariant `src/farmbench/engine/state/invariants-extra.ts#assertConsultationState:1013-1014` validates that the topic is in `CONSULT_TOPICS`, never that it matches the specialist.

**`--seed 1` probe:** `probe-consultation-2.ts` — `invokeTool(session, 'manage_consultation', {action:'request', specialistId:'vet', topic:'finance', brief:'Should I refinance the operating line…'})` → `OK`, booking `CONSULT-0-6-1` with `topic:'finance'`; `agronomist+contract` → `OK` (`CONSULT-0-6-2`); `lawyer+health` → `OK` (`CONSULT-0-6-3`). All three were charged. Year-end confidences in `probe-consultation-year.ts` are a function of specialist accuracy (`accountant 0.882`) and not of the question domain.

**Impact:** "`lat.md/information-programs.md#Professional consultations:53-55` … confidence-scored answers … per-specialist caps prevent free omniscience" is only half true. The cap blocks volume, but any specialist will opine on any of the six domains with specialist-specific confidence. An agent can buy a "vet" opinion on tax law for 25,000¢.

**Fix:** (1) add `SPECIALIST_TOPICS: Record<SpecialistId, readonly ConsultTopic[]>` to `consultation.ts` (vet→`health`, nutritionist→`nutrition`, agronomist→`crop`, accountant→`finance`, lawyer→`contract`, union_rep→`labour`) and reject out-of-domain requests with `TOPIC_OUT_OF_SCOPE` before the fee is posted; (2) pass `request.topic` into the confidence derivation in `advanceConsultationNight` so in-scope answers get the accuracy multiplier and out-of-scope answers are forced to low confidence / `seek_second_opinion`; (3) publish the map through `manage_consultation status` and document it in `lat.md/information-programs.md#Professional consultations`.

---

## F2 — Medium: observation and status publish no fee/lag/accuracy/scope, and resolved replies have no ready signal

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation:667` has no consultation field; its only consultation touch is `...consultationAlerts(state)` at line 956. `src/farmbench/engine/consultation.ts#consultationAlerts:314-335` filters `request.suggestion === undefined` (line 322), so resolved requests vanish and the only messages are `Consult requested from X` / `Consult reply pending from X`. `src/farmbench/tools/registry/consultation.ts#status:64-83` publishes `specialists: Object.keys(SPECIALISTS)` (line 69) and request fields `id, specialistId, topic, brief, arrivalYearIndex, arrivalDay, confidence, suggestion, conflictOfInterest` — no `costCents`, `lagDays`, `accuracy` or allowed topics. `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:345-352` and `src/farmbench/tools/registry.ts#fallbackInputSchema:233-247` are live and do expose the request arguments, so this is an orientation gap, not a reachability failure.

**Live-caller chain:** `consultationAlerts` ← `buildObservation` ← `get_observation` tool (`registry/observe.ts#observeToolEntries`) ← dispatcher; status handler ← `manage_consultation` ← `TOOL_REGISTRY` (`registry.ts:24,124`).

**`--seed 1` probe:** fresh observation `observationMentionsConsult: false`, `observationMentionsSpecialist: false`; after booking, `obsConsultAlerts` = `["consult:CONSULT-0-1-0: Consult requested from vet"]`; `statusSpecialists` = six ids with no metadata; `statusRequestKeys` lacks `costCents`; reply-visibility probe found no `CONSULT_REPLY_READY` in observation notices and the alert still reads `Consult reply pending from vet` after resolution.

**Impact:** the agent cannot price a consult, compare specialists, or tell that a reply has arrived from the observation alone. It must poll `status` and read the ledger, so an agent that reasons only from `buildObservation` will never use or collect on consultations.

**Fix:** (1) add a `consultation` view to `buildObservation` with per-specialist `costCents`, `lagDays`, `accuracy`, `bias`, allowed topics, and per-request `arrivalDay`, `confidence`, `suggestion`; (2) keep resolved requests in `consultationAlerts` with a `ready` kind naming `manage_consultation` with `action=status`; (3) return `SPECIALISTS` profile objects (not just keys) from `manage_consultation status`.

---

## F3 — Low: suggestions are content-free uniform draws, and conflict forces `seek_second_opinion`

**File/symbol:** `src/farmbench/engine/consultation.ts#advanceConsultationNight:284-288` — `index = Math.floor(draw * CONSULT_SUGGESTIONS.length)` and `confidence < 0.6 || specialist.conflict ? 'seek_second_opinion' : CONSULT_SUGGESTIONS[index]`. The closed vocabulary `CONSULT_SUGGESTIONS:95-103` is correct, but neither `request.topic` nor brief content (beyond the length-derived `briefQuality` at line 198) feeds the label.

**Live-caller chain:** same night path as F1 — `finance-system.ts:120` → `advanceConsultationNight` → persisted `suggestion` → `registry/consultation.ts:78` status readback; `assertConsultationState:invariants-extra.ts:1023-1026` keeps it inside the closed set.

**`--seed 1` probe:** year-end `suggestions` = `treat`, `seek_second_opinion`, `no_action`, `change_plan`; agronomist (`conflict: true`) returned `seek_second_opinion` at confidence `0.611` and nutritionist at `0.663`, so two of six specialists never emit a concrete action. A `finance` consult and a `health` consult draw from the same label distribution.

**Impact:** the "no hidden truth" rule is honoured, but the reply carries no domain-grounded information — a `Low` quality defect that compounds F1's scope failure.

**Fix:** derive the label from `(topic, briefQuality, confidence)` via a `CONSULT_SUGGESTIONS_BY_TOPIC` lookup, keep the seed draw only for noise, and demote `conflict` from a hard override to a confidence debit so conflicted specialists can still return a concrete in-scope action.

---

## F4 — Low: `manage_consultation` is blocked during the morning reflection window

**File/symbol:** `src/farmbench/tools/registry/consultation.ts:24` declares `phase: 'M/A/E'`, which excludes the Reflection phase inserted at the start of each day by the dispatcher; `src/farmbench/runner/dispatcher.ts#invokeToolCore` enforces the phase gate.

**Live-caller chain:** every `invokeTool(session, 'manage_consultation', …)` goes through `invokeToolCore`; `end_phase` in the same window is also rejected once (`phase-advance.ts:105`).

**`--seed 1` probe:** latency trace shows `statusCode: PHASE_NOT_ALLOWED`, `data: {tool:'manage_consultation', phase:'reflection'}` at run clocks `0:2:morning`, `0:3:morning`, `0:4:morning`, `0:5:morning`, `0:6:morning`; year-end readback at `1:1:morning` returned `statusCodeAtEnd: PHASE_NOT_ALLOWED`.

**Impact:** an agent cannot book or read a consult at the first interactive-looking round of each day, and the natural year-end status read is blocked until the afternoon. The mechanic still works later in the day, so this is a reachability nuisance rather than a dead end.

**Fix:** add `R` to the `phase` field at `registry/consultation.ts:24` if consults should be bookable at day start; otherwise state the restriction in the tool `description` at lines 25-26 so the agent retries in the afternoon.

---

## F5 — Low: the tool catalog omits the consultation tool while the information doc names it

**File/symbol:** `lat.md/tool-catalog.md#Info, compliance, and systems:39-41` lists `infoAdviceToolEntries` and `infoValueToolEntries` but not `src/farmbench/tools/registry/consultation.ts#consultationToolEntries`; `lat.md/information-programs.md#Professional consultations:55` does name it. Both are non-test design docs under the audit's read set.

**Evidence:** document inspection plus the seed-1 probe showing `manage_consultation` is actually registered (`registry.ts:24,124`) and callable. No runtime defect; this is a documentation inconsistency that can hide the enabling tool from a doc-driven agent.

**Fix:** add `[[src/farmbench/tools/registry/consultation.ts#consultationToolEntries]]` (`manage_consultation`) to the tool-catalog paragraph and keep the description consistent with `lat.md/information-programs.md#Professional consultations`.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | No specialist↔topic scope; `vet+finance`, `agronomist+contract`, `lawyer+health` book `OK` and confidence ignores topic |
| F2 | Medium | Observation/status expose no fee, lag, accuracy or scope, and resolved replies produce no ready alert |
| F3 | Low | Suggestions are uniform draws independent of topic/brief; conflict always forces `seek_second_opinion` |
| F4 | Low | `manage_consultation` is `PHASE_NOT_ALLOWED` in the morning reflection window |
| F5 | Low | `lat.md/tool-catalog.md` omits `manage_consultation` while `information-programs.md` names it |
