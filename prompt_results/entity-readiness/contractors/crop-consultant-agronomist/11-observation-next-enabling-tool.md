# Stage 11 — Observation and the next enabling tool

**Stage verdict:** Partially functional (source-verified; not runtime-probed).

`buildObservation` (through `buildObservationTail`) fans in
`consultationAlerts(state)`, and `runTick`'s Night chain adds the
`CONSULT_REPLY_READY` notice. Pending alerts expose reply day, budget counters,
brief quality and the conflict flag; advice alerts expose the suggestion,
confidence and a concrete enabling tool. Two gaps: the post-clear hint is a dead
end (AGRO-01), and a conflict hold is farm-wide (AGRO-05).

## Evidence matrix

| Gate | Public tool/action and schema | Registration / availability | Handler / mutation | Persisted state / invariants | Observation / alert | Ledger / NAV | Exact source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|
| Pending consult disclosure | `get_observation`; `manage_consultation action=status` | observe tools; phase `M/A/E` for status | `consultationAlerts` builds one pending alert per unresolved request: `arrivalDay`, `arrivalYearIndex`, `briefQuality`, `conflictOfInterest`, `costCents`, `used`, `max`, `perSpecialist`, `maxPerSpecialist`, `lifetimeUsed`, `deadlineDay = arrivalDay`, `replyState: 'pending'`, `enablingTool: 'manage_consultation action=status'` | record fields persisted | alert message: `Consult requested from agronomist; reply day <d>, brief quality <q>`; due-but-unresolved: `Consult reply pending from agronomist (reply day <d>); use <enablingTool>` | n/a | `engine/consultation.ts#consultationAlerts`; `engine/observe-views.ts#buildObservationTail` (alert fan-in line 7624); `engine/observe.ts#buildObservation` | source-verified |
| `CONSULT_REPLY_READY` notice | `get_observation` notices slice | n/a | `advanceConsultationNight` appends `{ id: 'NOTICE-CONSULT-'+id, code: 'CONSULT_REPLY_READY', message: '<specialist> replied to <id>' }` for each newly resolved record | `state.notices` | observation `notices` maps it via `noticeEnablingTool` → `manage_consultation` | n/a | `engine/consultation.ts#advanceConsultationNight`; `engine/observe-alerts.ts` line 5665; `engine/observe-views.ts` (allNotices) | source-verified |
| Advice disclosure | `get_observation` alert | n/a | `consultationAlerts` builds one advice alert per fresh resolved record: `replyState: 'ready'`, `suggestion`, `confidence`, `conflictOfInterest`, `expiresDay`, `secondOpinion` | `consultationIsFresh` gates the alert (90-day expiry) | message: `<specialist> consult <id> advises <suggestion>; enabling tool <tool> (conflict disclosed)` | n/a | `engine/consultation.ts#consultationAlerts`, `#consultEnablingTool` | source-verified |
| Expired advice | `get_observation` alert | n/a | expired resolved records produce a `CONSULT_REPLY_EXPIRED` alert with `enablingTool: 'manage_consultation action=request'` | `expiresYearIndex`/`expiresDay` | message names rebooking | n/a | `engine/consultation.ts#consultationAlerts` | source-verified |
| Suggestion set bounded | same | n/a | `CONSULT_SUGGESTIONS = ['investigate','treat','change_plan','seek_second_opinion','no_action']`; `CONFIDENT_CONSULT_SUGGESTIONS` for confident replies; invariant checks membership | `suggestion` invariant | alert reports `suggestion` | n/a | `engine/consultation.ts#CONSULT_SUGGESTIONS`, `#CONFIDENT_CONSULT_SUGGESTIONS`; `assertConsultationState` | source-verified |
| Low confidence / conflict → verification | same | n/a | `confidence < 0.6 → seek_second_opinion`; conflicted `treat`/`change_plan` → `seek_second_opinion` | `conflictNoted: true` | alert names `manage_consultation action=resolve_second_opinion` | n/a | `engine/consultation.ts#advanceConsultationNight` | source-verified |
| Concrete next tool | `get_observation` alert fields | n/a | `consultEnablingTool`: `treat → spray_field`, `change_plan → record_crop_plan`, `investigate → scout_field`, `seek_second_opinion → manage_consultation action=resolve_second_opinion`, `no_action → none` | n/a | `enablingTool` on every alert | n/a | `engine/consultation.ts#consultEnablingTool` | source-verified |

## Trace

1. **Pending before reply.** Right after booking, `buildObservation(state).alerts`
   contains `consult:<id>` with `replyState: 'pending'` and the reply day; the
   agent does not have to call `status` to know its own commitment.
2. **Reply discovery.** On arrival Night, `advanceConsultationNight` adds
   `NOTICE-CONSULT-<id>` with `CONSULT_REPLY_READY`; the next observation's
   `notices` includes it with `enablingTool: 'manage_consultation'`.
3. **Advice alert.** The next observation also includes `consult:<id>:advice`
   with `suggestion`, `confidence`, `conflictOfInterest` and the concrete
   `enablingTool`.
4. **Structured, not parsed.** `AlertObservation` declares the consult fields
   (`arrivalDay`, `briefQuality`, `conflictOfInterest`, `costCents`, `used`,
   `max`, `perSpecialist`, `maxPerSpecialist`, `suggestion`, `confidence`), and
   `consultationAlerts` spreads them, so a UI/agent can read them without
   regexing the message.
5. **Expiry.** After `arrival + 90 days`, the advice alert becomes an expired
   alert and the spray gate ignores the stale advice (`consultationIsFresh`),
   avoiding a permanent lock.
6. **Status parity.** `manage_consultation action=status` returns the same
   fields for every retained record plus `enablingTool`.

## Defects touching this stage

- **AGRO-01 (Medium):** after `resolve_second_opinion` clears, the advice alert
  and `consultEnablingTool` still report `seek_second_opinion` and
  `manage_consultation action=resolve_second_opinion`, which is refused with
  `PRECONDITION_FAILED` because a cleared opinion is final. The agent is handed
  a next tool that cannot be called.
- **AGRO-05 (Low):** a conflict hold is presented onto any field's `spray_field`
  call, not just the field the brief described.
