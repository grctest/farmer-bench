# Findings and fixes — paid consultation

All findings are **source-verified**; no runtime probe was executed (`bun` unavailable).

## MEDIUM-1 — Most resolved replies are not surfaced in the observation tail

`src/farmbench/engine/consultation.ts#consultationAlerts` emits "advice" alerts only for `specialistId === 'agronomist' && topic === 'crop'` with a fresh suggestion (lines 1270-1287) and "expired" alerts only for `union_rep`/`labour`. A resolved vet, nutritionist, accountant or lawyer reply — fee paid, latency honoured, scope respected — never appears in `buildObservation`; the agent must call `manage_consultation status` to discover it. This weakens the "observable" part of the contract.

**Fix:** generalize the `advice` branch to all `request.suggestion !== undefined && consultationIsFresh(...)` records, publishing `suggestion`, `confidence`, `conflictOfInterest` and `consultEnablingTool(request)` (the same field the pending branch already uses).

## LOW-2 — `deadlineDay` in consultation alerts is actually the arrival day

`consultationAlerts.shared()` (`consultation.ts:1228-1238`) sets `deadlineDay: request.arrivalDay` even though `arrivalDay` is already published. The real usability deadline is `expiresYearIndex`/`expiresDay` (requested arrival + `STALE_ADVICE_DAYS = 90`, set in `requestConsultation` line 424). An agent reading `deadlineDay` will misjudge when advice goes stale.

**Fix:** remove `deadlineDay` (or set it from `expiresYearIndex`/`expiresDay`) and keep `arrivalDay` as the reply date.

## LOW-3 — `health` consult refusal names no enabling tool

`requestConsultation` refuses `topic: 'health'` when `state.livestock.length === 0` (`consultation.ts:327-339`) with a `VALIDATION_ERROR` that carries no `enablingTool`. An agent cannot tell how to make the consult possible.

**Fix:** include `enablingTool: 'buy_livestock'` (or the herd-acquisition tool actually registered) in that rejection's `data`.

## Verified working (no fix needed)

- `requestConsultation` debits the published fee through `professional_fees`/`cash` and uses persisted reputation, never a caller fee.
- `advanceConsultationNight` resolves only on/after the `addInfoDays`-derived arrival date, on the isolated `consult.reliability` stream, wired into the night sweep.
- Each specialist is limited to one published topic; out-of-scope requests are rejected before charging.
- Suggestions come from the closed `CONSULT_SUGGESTIONS` vocabulary; no free-form or hidden-truth text is returned.
- `MAX_CONSULTATIONS = 24` and `MAX_CONSULTS_PER_SPECIALIST = 6`/year, duplicate-brief window and `assertConsultationState` all enforce the cap.
