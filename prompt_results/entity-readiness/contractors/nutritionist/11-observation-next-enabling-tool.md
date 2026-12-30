# 11. Observation and the next enabling tool

## Scope

Verify `buildObservation` and `runTick` disclose the pending consult, reply
day, budget used, brief quality and conflict flag, and the
`CONSULT_REPLY_READY` notice. Verify the suggestion is one of the bounded set,
low confidence or conflict drives `seek_second_opinion`, and observation names
the concrete next feed action rather than leaving hidden state.

## Evidence matrix

| Check | Tool schema | Handler | Persistence | Observation / alert | Symbol | Evidence |
|---|---|---|---|---|---|---|
| Pending consult alert | `buildObservation` alerts array | `consultationAlerts` | `ConsultationRecord` | `replyState:'pending'`, `arrivalDay`, `briefQuality`, `conflictOfInterest`, `used`/`max`, `perSpecialist` | `consultation.ts#consultationAlerts` | source-verified |
| Reply-ready alert | same | `consultationAlerts` | `suggestion`, `confidence`, `expiresDay` | `replyState:'ready'`, `enablingTool` | `consultationAlerts` | source-verified |
| Notice | notices array | `advanceConsultationNight` | `NOTICE-CONSULT-<id>` code `CONSULT_REPLY_READY` | message lists specialist + id | `advanceConsultationNight`, `observe-alerts.ts#noticeEnablingTool` | source-verified |
| Notice enabling tool | notice readout | `noticeEnablingTool` | — | `manage_consultation` | `observe-alerts.ts` | source-verified |
| Suggestion vocabulary | record schema | `CONFIDENT_CONSULT_SUGGESTIONS` + low-confidence/conflict | `consultation.ts` | `investigate|treat|change_plan|seek_second_opinion|no_action` | `consultation.ts#CONSULT_SUGGESTIONS` | source-verified |
| Low-confidence rule | reply | `advanceConsultationNight` | `confidence < 0.6` → `seek_second_opinion` | — | `advanceConsultationNight` | source-verified |
| Conflict rule | reply | `advanceConsultationNight` | conflicted `treat`/`change_plan` → `seek_second_opinion` | — | `advanceConsultationNight` | source-verified |
| Next feed action | alert/status `enablingTool` | `consultEnablingTool` | — | `investigate` → `manage_livestock action=feed`; `treat`/`change_plan` → `manage_consultation action=apply_advice`; `seek_second_opinion` → `resolve_second_opinion`; `no_action` → `none` | `consultEnablingTool` | source-verified |
| Expired alert | observation | `consultationAlerts` | expiry | `replyState:'expired'`, `enablingTool: manage_consultation action=request` | `consultationAlerts` | source-verified |
| Year/horizon disclosure | clock/status | `consultationAlerts` | — | `arrivalYearIndex`, `deadlineDay` | `consultationAlerts` | source-verified |

## Trace

- **Alert feed:** `buildObservationTail` merges `...consultationAlerts(state)`
  into the observation `alerts` array. Each alert carries `arrivalDay`,
  `briefQuality`, `conflictOfInterest`, `costCents`, `used`, `max`,
  `perSpecialist`, `maxPerSpecialist`, `lifetimeUsed`, optional `suggestion`,
  `confidence`, `expiresDay` and `secondOpinion`. `AlertObservation` declares
  those fields.
- **Pending message:** reports `reply day <arrivalDay>` and brief quality; once
  the arrival day is reached but before Night resolution, the message says the
  reply is pending and names the next tool.
- **Notice:** when a reply resolves, `advanceConsultationNight` appends
  `CONSULT_REPLY_READY` with `specialistId replied to <id>`; the notice map
  routes it to `manage_consultation`.
- **Enabling tool:** `consultEnablingTool` is topic- and suggestion-driven. For
  `nutrition`: `treat`/`change_plan` → `apply_advice`; `investigate` →
  `manage_livestock action=feed`; `seek_second_opinion` →
  `resolve_second_opinion`; `no_action` → `none`; missing suggestion →
  `status`.
- **Low confidence / conflict:** `confidence < 0.6` yields
  `seek_second_opinion`; conflicted confident `treat`/`change_plan` is rewritten
  to `seek_second_opinion`; the record is limited to the five-value
  `CONSULT_SUGGESTIONS`.

## Caveat

After a `seek_second_opinion` is cleared, `consultEnablingTool` still names
`resolve_second_opinion` (which now returns `PRECONDITION_FAILED`) and the
alert still reports `advises seek_second_opinion` (NUTR-01). This is the one
observability dead end.

## Stage outcome

**Observable / next enabling tool: mostly functional (source-verified).** The
observation discloses pending/ready/expired state, budget, brief quality,
conflict and the concrete next tool; the post-clear hint is stale under
NUTR-01.
