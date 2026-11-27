# Findings and fixes — Crop consultant / Agronomist

All findings are **source-verified** from current `src/` (no runtime probe). Severity: Critical = core-loop blocker / state corruption / crash / money mint; High = advertised capability dead, materially misleading, economically exploitable or major compliance gap; Medium = partial mechanic, hidden state or material agent friction; Low = localized schema/document/helper drift.

Counts: Critical 1, High 2, Medium 2, Low 5.

---

## AGRO-001 — Critical — Conflicted agronomist reply permanently locks out `spray_field` with no working second opinion

The agronomist is published with `conflict: true` (`src/farmbench/engine/consultation.ts:25-32`), so `advanceConsultationNight` always selects `'seek_second_opinion'` regardless of confidence (`src/farmbench/engine/consultation.ts:318-322`: `confidence < 0.6 || specialist.conflict`). The only machine consumer of a resolved crop consult is `sprayThresholdBlock` (`src/farmbench/tools/registry/field-work-resistance.ts:127-154`), which selects the most recent resolved agronomist `crop` consult **globally — it is not field-scoped** (`:127-133`) — with **no freshness window** (unlike scouting's 45-day cap at `:10, :102`) and returns `BELOW_ACTION_THRESHOLD`, gating `spray_field` (`src/farmbench/tools/registry/field-work.ts:126-135`). Because the reply never expires and no other specialist is `crop`-qualified (`SPECIALIST_TOPICS`, `consultation.ts:99-108`), a single paid consult refuses `spray_field` on **every field** for the rest of the run; the advertised enabling tool `manage_consultation` only buys another agronomist consult that yields the same block. The farmer can pay 15000¢ for advice and then can never treat. This blocks the core loop (pay → advise → decide `treat`/`no_action`) and is the only "effect" the advice has.

**Fix:** in `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock`, bound the consult-based block by an arrival-day freshness window (as scouting already does) and/or restrict it to genuinely low `confidence` rather than the `seek_second_opinion` label; add a real second-opinion resolution path (e.g. a non-conflicted `extension_bulletin`/crop source or a `resolve_second_opinion` action in `src/farmbench/tools/registry/consultation.ts`) that can clear or downgrade the block; stop treating `conflict` as an unconditional veto in `src/farmbench/engine/consultation.ts#advanceConsultationNight`.

- Positive regression: request an agronomist consult, wait 3 days, then confirm a fresh, gated `spray_field` can still be booked (with machine/operator/cert) and that a second opinion can clear the block.
- Negative regression: confirm a genuinely low-confidence advice still blocks spray with `BELOW_ACTION_THRESHOLD` naming the correct enabling tool, and that no `spray_field` succeeds from a caller-forged consult record.

## AGRO-002 — High — Counterparty standing is never read or updated by the consultation path

`src/farmbench/engine/reputation.ts#COUNTERPARTY` (`:18-28`) has no `agronomist` or `crop_consultant` key, and `src/farmbench/engine/consultation.ts` never imports or calls any reputation helper (`requestConsultation` `:183-275`, `advanceConsultationNight` `:282-345`). The prompt's stage-10 requirement — standing persisted state read and updated by the consultation, conflict durable and observable through standing — is unmet. The conflict flag is persisted in the record (`consultation.ts:244`) but has no standing consequence.

**Fix:** add `agronomist`/`cropConsultant` keys to `src/farmbench/engine/reputation.ts#COUNTERPARTY`; call `adjustReputation`/`recordSaleReputation` in `src/farmbench/engine/consultation.ts#requestConsultation` and `#advanceConsultationNight` (deterministic, bounded deltas), and expose the standing through `manage_consultation status` and `get_reputation_status`.

- Positive regression: a booked consult changes the agronomist counterparty score by the published delta and the observation/status tool reports the new band.
- Negative regression: a caller cannot set standing via tool args; two identical bookings produce identical scores; a cancelled/rejected consult leaves standing unchanged.

## AGRO-003 — High — Published reliability model is inert for the agronomist

The agronomist profile advertises accuracy `0.86`, bias `0.12` and `briefQuality = clamp(0.6 + len/200, 0.5, 1)` (`src/farmbench/engine/consultation.ts:25-32, :232`). `advanceConsultationNight` computes `skill = accuracy * briefQuality` and a clamped `confidence` (`:307-315`), but the suggestion is decided by `confidence < 0.6 || specialist.conflict` (`:318-322`). Since `conflict` is always true for the agronomist, `accuracy`, `bias`, and brief detail can never change the emitted advice; `confidence` is only stored and echoed (status tool `src/farmbench/tools/registry/consultation.ts:77`) and never changes what the agent should do. The advertised "0.86 accuracy / 0.12 bias improves with brief quality" is materially misleading for this entity.

**Fix:** in `src/farmbench/engine/consultation.ts#advanceConsultationNight`, let `confidence`/`skill` drive the suggestion for conflict specialists too — e.g. a high-confidence conflicted reply may still emit `treat`/`change_plan` with a disclosed `sellsRecommendation` bias flag, while low-confidence replies emit `seek_second_opinion`; make the bias term actually shift the action distribution rather than only the confidence scalar.

- Positive regression: with a long, high-quality brief the reply can emit a concrete action; with a short brief it more often seeks a second opinion; accuracy/bias changes move the observed suggestion distribution.
- Negative regression: `confidence` stays within `[0.3, 1]`, no branch can emit a suggestion outside `CONSULT_SUGGESTIONS`, and no caller argument can raise accuracy or lower bias.

## AGRO-004 — Medium — No enabling-tool mapping from `treat`/`change_plan`/`investigate` suggestions

No code maps the other four suggestions to real tools. The only consumer of any suggestion is the spray block (`src/farmbench/tools/registry/field-work-resistance.ts:127-154`); `consultationAlerts` (`src/farmbench/engine/consultation.ts:348-369`) emits only a text message and names no next tool, so the observation's `enablingTool` inference (`src/farmbench/engine/observe-views.ts:2164-2175`) finds nothing. Advice therefore changes no crop state (correct by design) but gives the agent no concrete follow-up, and `change_plan`/`investigate`/`treat` are inert strings.

**Fix:** add an advisory-to-tool map in `src/farmbench/engine/consultation.ts#consultationAlerts` / `src/farmbench/engine/observe-views.ts`: `treat → spray_field`, `change_plan → record_crop_plan`, `investigate → scout_field`, `seek_second_opinion → manage_consultation`, `no_action → none`; optionally add a `follow_consult_advice` tool in `src/farmbench/tools/registry/consultation.ts` that binds the suggestion to the real gated tool. Keep advice and execution distinct — the tool must still run the normal gates.

- Positive regression: a `treat` suggestion produces an observation alert naming `spray_field`, and following it still enforces product/label/PHI/REI gates.
- Negative regression: a caller-supplied suggestion cannot bypass a gate or mutate field state without the real tool.

## AGRO-005 — Medium — Observation omits reply day, budget used, brief quality, conflict flag and next tool

`consultationAlerts` returns only `id`/`kind`/`message`/`severity` (`src/farmbench/engine/consultation.ts:348-369`), even though the record holds `arrivalDay`, `briefQuality`, `conflictOfInterest`, `costCents` (`:122-136`). The `CONSULT_REPLY_READY` notice is posted (`:333-343`) and published through the capped notice list (`src/farmbench/engine/observe-views.ts:2212-2237, 2435`), but the pending alert gives no reply day, no 24/6 budget usage, and no enabling tool (the inference at `:2164-2175` finds no `call X`/`requires`/`enablingTool`).

**Fix:** enrich `consultationAlerts` with `arrivalDay`, `arrivalYearIndex`, `briefQuality`, `conflictOfInterest`, `costCents`, `used/MAX_CONSULTATIONS`, `perSpecialist/MAX_CONSULTS_PER_SPECIALIST` and `enablingTool: 'manage_consultation'`.

- Positive regression: a pending consult observation shows the exact reply day, conflict flag, brief quality and the `manage_consultation` tool name.
- Negative regression: no private/hidden truth is leaked; capped alerts still retain actionable consult items.

## AGRO-006 — Low — Tool name `manage_consultation` vs prompt/design `request_consultation`

`consultationToolEntries` registers exactly one tool named `manage_consultation` with `action` values `request`/`status` (`src/farmbench/tools/registry/consultation.ts:17-30`). Neither the public tool name nor an alias `request_consultation` exists; `lat.md/information-programs.md:55` documents `manage_consultation`, while the prompt expects `request_consultation`. A correctly reasoned agent that calls `request_consultation` gets `NOT_FOUND`.

**Fix:** document the actual name in persona prompts, or register a non-duplicating alias/redirect in `src/farmbench/tools/registry/consultation.ts#consultationToolEntries` that resolves to the same handler without a second registry entry.

- Positive regression: an agent using either name reaches the book/status handler.
- Negative regression: no duplicate tool name in `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:432-441` still throws on duplicates).

## AGRO-007 — Low — Generated schema has no required-argument alternatives

`manage_consultation` has no hand-written `inputSchema` and is absent from `REQUIRED_TOOL_ARGS` (`src/farmbench/tools/registry.ts:259-313`), so its generated closed schema (`fallbackInputSchema` `:243-255`) declares `action`, `specialistId`, `specialist_id`, `topic`, `subject`, `brief`, `question` but no `required` fields. A `request` call missing `specialistId`/`topic`/`brief` passes Ajv validation and only fails in the handler as `UNKNOWN_PRODUCT`/`VALIDATION_ERROR`.

**Fix:** add a `manage_consultation` entry to `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` with `anyOf` alternatives (`action`/`verb`, `specialistId`/`specialist_id`, `topic`/`subject`, `brief`/`question`), so `withRequiredArgs` (`:352-...`) publishes them.

- Positive regression: provider schema lists the required alternatives and a missing brief is rejected at dispatch with `VALIDATION_ERROR`.
- Negative regression: status calls (which need no brief/specialist) remain valid.

## AGRO-008 — Low — `crop_consultant` information-source lag disagrees with the specialist

`src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES` `crop_consultant` (`:70-78`) matches the agronomist on `accuracy 0.86`, `bias 0.12`, `costCents 15_000` and `sellsRecommendation true`, but declares `lagDays: 1` while `SPECIALISTS.agronomist.lagDays` is `3` (`src/farmbench/engine/consultation.ts:28`). The two surfaces are distinct, but the divergent lag is undocumented drift for an entity whose timing depends on the 3-day lag.

**Fix:** align `lagDays` to 3 or document that the info-source lag is staleness-to-event (not reply latency) in `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES` and `lat.md/information-programs.md`.

- Positive regression: both surfaces report the same reply-lag figure, or each documents its distinct semantics.
- Negative regression: no pricing/bias change leaks into caller-controlled values.

## AGRO-009 — Low — Invariant caps hardcoded instead of importing constants

`src/farmbench/engine/state/invariants-extra.ts#assertConsultationState` hardcodes `24` (`:1009`) and `6` (`:1041`) instead of importing `MAX_CONSULTATIONS`/`MAX_CONSULTS_PER_SPECIALIST` from `src/farmbench/engine/consultation.ts`. Behavior matches today, but a future constant change would desync booking from validation.

**Fix:** import and use the two constants in `assertConsultationState`.

- Positive regression: changing either constant changes booking and invariant caps together.
- Negative regression: a 25th consult or 7th per-specialist consult still fails both booking and state validation.

## AGRO-010 — Low — Late-year consult resolves past the 365-day horizon with no warning

`requestConsultation` schedules arrival with `addInfoDays` (`src/farmbench/engine/consultation.ts:227-230`), which rolls into `yearIndex + 1` (`src/farmbench/engine/info-state.ts:196-205`). A consult booked near day 365 resolves outside the run horizon, so the 15000¢ is spent with no reply; the observation never discloses `arrivalYearIndex`.

**Fix:** in `src/farmbench/engine/consultation.ts#requestConsultation`, reject (or warn) when `arrival.yearIndex > clock.yearIndex` and the run horizon is 365 days; surface `arrivalYearIndex` in `consultationAlerts`.

- Positive regression: a too-late booking is rejected with a specific code before charge, or clearly warned.
- Negative regression: an early booking still schedules a reply within the horizon and resolves on Night.
