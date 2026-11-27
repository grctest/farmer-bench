# Findings and fixes — nutritionist specialist

Source-only audit. All findings are **source-verified** in current `src/`; no runtime probe was run. Ranking: Critical = core-loop blocker / state corruption / harness crash / money mint; High = advertised capability dead, materially misleading, economically exploitable or major compliance gap; Medium = partial mechanic, hidden state or material agent friction; Low = localized schema/document/helper drift.

## NUT-001 — Critical — Nutritionist advice never reaches feed/FCR/mineral/copper state

`manage_consultation` produces a generic `suggestion` string, but no ration, feed, herd or copper tool reads it. The only consultation-suggestion consumer in the tree is crop/agronomist-specific (`src/farmbench/tools/registry/field-work-resistance.ts:127-153`, filters `specialistId === 'agronomist' && topic === 'crop'`). `requestConsultation` mutates only the consultation seam, ledger and cash (`src/farmbench/engine/consultation.ts:263-274`); `advanceConsultationNight` mutates only the seam and notices (`:331-344`). Real ration actions (`src/farmbench/tools/registry/inputs.ts:480` `mix_tmr`; `src/farmbench/tools/livestock/livestock.ts:17` `manage_livestock` feed) are independent, so advice and effect are two disconnected products. This is the core-loop blocker for the entity.

**Fix:** add a live consumer of resolved nutritionist consults. Concretely, in `src/farmbench/tools/registry/inputs.ts#mix_tmr` and/or `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` feed path, accept an optional `consultationId`, require `consultationsFor(state)` to contain a resolved record with `specialistId === 'nutritionist'`, `topic === 'nutrition'`, and derive ration components/`rationId` from the published suggestion/confidence — never from caller-supplied `diagnosis`. Gate any copper-bearing component through `src/farmbench/engine/livestock-nutrition.ts#assessCopperRisk` before mutating lots, and post feed costs through the normal lot valuation path. Alternatively add a dedicated `apply_consultation_advice` tool in `src/farmbench/tools/registry/consultation.ts#consultationToolEntries` that calls the same engine helpers, with its own invariant in `src/farmbench/engine/state/invariants-extra.ts#assertConsultationState`.

- **Positive regression:** on seed 42, book `manage_consultation request` with `specialistId:'nutritionist', topic:'nutrition', brief:'poor FCR and copper concerns in dairy herd'`, advance two Nights, call status to obtain `id`, then apply the advice through the ration tool with that `id`; assert the ration/herd FCR or mineral field changes, feed costs post once, and the 12000¢ fee is not re-charged.
- **Negative regression:** the same call before the reply resolves, with a different `consultationId`, or with an out-of-scope `topic:'crop'`, must leave inventory/herds unchanged and charge 0¢ extra; a copper component that fails `assessCopperRisk` must be rejected with no mutation.

## NUT-002 — Critical — Every nutritionist consult recommends an unobtainable second opinion

`src/farmbench/engine/consultation.ts:33-40` sets `nutritionist.conflict = true`; `advanceConsultationNight` forces `suggestion = 'seek_second_opinion'` for any conflicted specialist regardless of draw or confidence (`:319-322`). The closed suggestion set (`:111-119`) therefore has four unreachable values for this specialist. `SPECIALIST_TOPICS` maps `nutrition` exclusively to `nutritionist` (`:99-108`), and the only `seek_second_opinion` consumer is the crop consult gate (`src/farmbench/tools/registry/field-work-resistance.ts:140-153`). The agent pays 12000¢ for an instruction it cannot execute.

**Fix:** make the disclosed conflict actionable without weakening the anti-product-bias rule. In `src/farmbench/engine/consultation.ts#advanceConsultationNight`, keep the conflict discount but allow a concrete suggestion paired with a durable `conflictNoted` flag (add to `ConsultationRecord` at `:122-136`), or add a genuinely qualified second specialist for `nutrition` in `SPECIALISTS`/`SPECIALIST_TOPICS` plus an explicit `action:'request_second_opinion'` branch in `src/farmbench/tools/registry/consultation.ts#consultationToolEntries`. Update `assertConsultationState` (`invariants-extra.ts:1006-1044`) for any new field/specialist.

- **Positive regression:** a conflicted nutrition consult yields `conflictOfInterest:true` together with either an executable suggestion or a second-opinion consult that can actually be booked under `nutrition`; the agent can complete the loop without buying a product.
- **Negative regression:** a low-confidence or conflicted reply must never produce a confident `treat`/`change_plan` product recommendation; requesting `topic:'nutrition'` from a specialist not qualified for it still returns `VALIDATION_ERROR` with no charge.

## NUT-003 — High — 0.82 accuracy, 0.10 bias and brief quality are inert for nutrition

`skill = specialist.accuracy * request.briefQuality` (`src/farmbench/engine/consultation.ts:307`) with `briefQuality ∈ [0.5,1]` (`:232`), so skill never exceeds the published 0.82. `confidence` is clamped and stored (`:308-315`) but no nutritionist consumer reads it; `suggestion` is decided by `draw` and the conflict flag (`:318-322`). For the agronomist, confidence gates a real spray decision (`field-work-resistance.ts:140-153`); for the nutritionist it is a dead scalar. A 500-character brief and a 12-character brief have identical actionable output.

**Fix:** once NUT-001 lands, consume `confidence` in that path (e.g., scale the ration change or require `confidence >= 0.6` for `change_plan`, else `seek_second_opinion`), and change the misleading comment at `consultation.ts:231` from "amplifies accuracy" to describe the actual discount. If no consumer is added, remove `briefQuality`/`confidence` from the published model rather than advertising an inert lever.

- **Positive regression:** with NUT-001 wired, a longer brief raises `confidence` within `[0.3,0.82]` and changes an observable ration decision; the published accuracy/bias appear in the decision, not just in status JSON.
- **Negative regression:** a brief shorter than 12 chars is rejected with `VALIDATION_ERROR` and zero charge; no brief length can push confidence above 0.82 or mint cash.

## NUT-004 — High — Consultation has no reputation/standing consequence

`src/farmbench/engine/consultation.ts:9-13` imports no reputation module and calls no `adjustReputation`; `src/farmbench/engine/reputation.ts:18-28` has no nutritionist/specialist `COUNTERPARTY` key. Standing is persisted elsewhere (`reputation.ts:84`) and priced through multipliers (`:61-69`), but the consult path neither reads nor updates it. The audit prompt requires standing consequences; current design docs (`lat.md/information-programs.md:51-55`) do not publish them.

**Fix:** add `COUNTERPARTY.nutritionist` in `src/farmbench/engine/reputation.ts#COUNTERPARTY`, call `adjustReputation` on booking/response in `src/farmbench/engine/consultation.ts#requestConsultation` and `#advanceConsultationNight` using state-derived deltas (not caller arguments), expose the score in `src/farmbench/tools/registry/consultation.ts#consultationToolEntries` status data, and extend `src/farmbench/engine/state/invariants-extra.ts#assertConsultationState` / community invariants for the new seam.

- **Positive regression:** a booked/resolved nutrition consult updates the counterparty record and the status tool reports it; repeated consults accumulate bounded deltas that survive a tick.
- **Negative regression:** an out-of-scope, short-brief, capped or unfunded request leaves reputation unchanged and charges nothing.

## NUT-005 — Medium — Observation hides the reply details and names no enabling tool

`consultationAlerts` emits only `id` and specialist id with pending/arrived text (`src/farmbench/engine/consultation.ts:354-367`), resolved records are filtered out (`:355`), and `buildObservation` merely spreads the alerts (`observe-views.ts:2147`). `CONSULT_REPLY_READY` is absent from `NOTICE_TOOL_BY_CODE` (`src/farmbench/engine/observe-alerts.ts:1495-1547`), so `noticeEnablingTool` returns undefined (`:1550-1556`) and the notice is passive and can be dropped by the cap (`observe-views.ts:2225-2237`). Reply day, budget used, brief quality, conflict flag and suggestion are reachable only via `manage_consultation status`.

**Fix:** extend `src/farmbench/engine/consultation.ts#consultationAlerts` to include `arrivalDay`, `briefQuality`, `conflictOfInterest`, `budgetUsed`, suggestion-readiness and `enablingTool:'manage_consultation'`; add `CONSULT_REPLY_READY: 'manage_consultation'` to `NOTICE_TOOL_BY_CODE` in `src/farmbench/engine/observe-alerts.ts`.

- **Positive regression:** on the day the reply lands, observation shows a medium/high actionable alert naming `manage_consultation`, the reply day and conflict flag; the agent can read the suggestion without a hidden-state lookup.
- **Negative regression:** with no consultation seam, observation emits no consult alerts/notices; a passive notice being capped never hides the actionable alert.

## NUT-006 — Medium — Late-horizon booking charges but cannot resolve in-run

`requestConsultation` charges immediately (`src/farmbench/engine/consultation.ts:246-262`) and computes arrival with `addInfoDays` (`src/farmbench/engine/info-state.ts:196-205`). A request on day 364 or 365 of year 0 arrives in year 1, outside a 365-day run; no horizon guard or refund path exists. The Night resolver uses ordinal dates (`:289`) but the run ends before resolution.

**Fix:** pass the run horizon into `src/farmbench/engine/consultation.ts#requestConsultation` (from the dispatcher session's `horizonEndAbsoluteDay`) and reject with `VALIDATION_ERROR` when `arrivalYearIndex*365 + arrivalDay` exceeds the horizon, before the ledger posting; or defer the charge to reply time. Update `src/farmbench/tools/registry/consultation.ts#consultationToolEntries` to surface the rejection reason.

- **Positive regression:** a day-100 nutrition request schedules arrival on day 102 and resolves/reports normally.
- **Negative regression:** a day-364 nutrition request returns `VALIDATION_ERROR`, charges 0¢ and creates no record; an already-paid late request must not silently disappear from the seam.

## NUT-007 — Low — Consultation invariant drifts from engine constants and omits catalog cross-checks

`src/farmbench/engine/state/invariants-extra.ts#assertConsultationState` hardcodes 24 and 6 (`:1009,1041`) instead of importing `MAX_CONSULTATIONS`/`MAX_CONSULTS_PER_SPECIALIST` from `src/farmbench/engine/consultation.ts:76-78`, and checks only `costCents >= 0`, confidence range, brief non-empty and vocabulary membership (`:1022-1039`). It does not verify `costCents === SPECIALISTS[id].costCents`, `briefQuality ∈ [0.5,1]`, `conflictOfInterest === SPECIALISTS[id].conflict`, or `arrivalYearIndex` bounds. A forged seam could pass while misrepresenting the published model.

**Fix:** import the engine constants and `SPECIALISTS` into `assertConsultationState`; add per-record equality/range checks and a non-negative `arrivalYearIndex` check.

- **Positive regression:** a legitimately booked nutritionist record passes the invariant on every tick and persisted read.
- **Negative regression:** a hand-crafted record with `costCents: 1`, `conflictOfInterest:false`, `briefQuality: 5` or duplicate id fails `assertStateInvariants` with a consultation-attributed error.

## NUT-008 — Low — Tool-name drift: `request_consultation` vs shipped `manage_consultation`

The prompt/design surface names `request_consultation`; the shipped single entry is `manage_consultation` with `action:'request'|'status'` (`src/farmbench/tools/registry/consultation.ts:21-30`), registered once at `src/farmbench/tools/registry.ts:130`. No alias registration was added (which would risk duplicate-name rejection at `registry.ts:432-441`). This is documentation/probe drift, not a runtime defect.

**Fix:** update the audit prompt/cheat-sheet and any probe scripts to use `manage_consultation`, or add a non-registry alias resolver in `src/farmbench/tools/registry.ts#findTool` that maps the legacy name to the existing entry without creating a second `TOOL_REGISTRY` row.

- **Positive regression:** a probe calling the documented name resolves to the one live consultation handler and books a consult once.
- **Negative regression:** registry construction still throws on a genuine duplicate `manage_consultation` entry; `providerVisibleTools()` and `exportToolSchemas()` list exactly one consult tool.

## Severity summary

| ID | Severity | One-line impact |
|---|---|---|
| NUT-001 | Critical | Advice never reaches ration/herd/copper state; core entity loop disconnected. |
| NUT-002 | Critical | Only suggestion is an unobtainable second opinion; 12000¢ buys no executable answer. |
| NUT-003 | High | Published accuracy/bias/brief quality are inert scalars for this specialist. |
| NUT-004 | High | No reputation or standing read/update for the consultation. |
| NUT-005 | Medium | Observation hides reply details and the reply notice has no enabling tool. |
| NUT-006 | Medium | Final-two-day booking charges with no in-run reply. |
| NUT-007 | Low | Invariant copies caps as literals and omits catalog cross-checks. |
| NUT-008 | Low | Documented tool name differs from shipped name. |
