# Stage 11 – Observation and the next enabling tool

Audit parameters: seed `farmbench-audit-vet-01` · ruleset `realism_v1` · opening scenario `default home-place farm` · horizon 365 days. Source-only: no runtime probe was run; runtime behaviour is **not re-probed**.

## What the stage requires

`buildObservation` and `runTick` disclose the pending consult, its reply day, the 24/6 budget used, the brief quality, the suggestion and the `CONSULT_REPLY_READY` notice. The suggestion is one of `investigate`, `treat`, `change_plan`, `seek_second_opinion`, `no_action`; low confidence or a conflict drives `seek_second_opinion`; the observation names the concrete next tool (`call_vet`, a care task or a diagnostic).

## Evidence matrix

| # | Claim | Evidence class | Exact source | Result |
|---|---|---|---|---|
| 11.1 | Consultation alerts feed the observation | source-verified | `consultation.ts#consultationAlerts` l.1422-1521 → `observe-views.ts` l.5061 |
| 11.2 | A pending consult is disclosed with its reply day | source-verified | `consultationAlerts` l.1463-1480 (`arrivalDay`, `deadlineDay`, message) | Pass |
| 11.3 | Annual budget used/max and per-specialist used/max are disclosed | source-verified | l.1432-1445, l.1478-1479; `AlertObservation` fields `used`, `max`, `perSpecialist`, `maxPerSpecialist` (`observe.ts` l.2035-2038) | Pass |
| 11.4 | Brief quality is disclosed | source-verified | l.1438, l.1474; `AlertObservation.briefQuality` l.2032 | Pass |
| 11.5 | The suggestion and confidence are disclosed on a resolved reply | source-verified | l.1481-1500; `AlertObservation.suggestion`/`confidence` l.2039-2040 | Pass |
| 11.6 | `CONSULT_REPLY_READY` is emitted once per resolved request | source-verified | `consultation.ts` l.749-759 (`NOTICE-CONSULT-<id>`) | Pass |
| 11.7 | The notice names the enabling tool | source-verified | notice carries no `enablingTool`, but observation resolves the code via `NOTICE_TOOL_BY_CODE` (`observe-alerts.ts` l.4501) in `observe-views.ts` l.5184-5197 | Pass |
| 11.8 | The suggestion is always in the closed set | source-verified | l.638-641 over `CONFIDENT_CONSULT_SUGGESTIONS` l.187-192 and `seek_second_opinion`; invariant `invariants-extra.ts` l.1612-1615 | Pass |
| 11.9 | Low confidence drives `seek_second_opinion` | source-verified | l.638-641 | Pass |
| 11.10 | The vet's no-conflict status means no conflict-driven redirect | source-verified | `SPECIALISTS.vet.conflict: false` l.43; redirect is crop/agronomist-only l.694-700 | Pass |
| 11.11 | The observation names the concrete next tool for every vet suggestion | source-verified | `consultEnablingTool` l.1186-1199: `if (request.topic === 'health') return 'manage_livestock action=call_vet'` (l.1187) short-circuits `seek_second_opinion` → `resolve_second_opinion` and `no_action` → `none` | **Fail** (VET-106) |
| 11.12 | The pending alert's next tool is appropriate | source-verified | committed test `contractors-veterinarian.test.ts` l.203-207 asserts `call_vet` for a pending vet consult | Intended by test; arguably premature since the reply has not arrived |
| 11.13 | Stale resolved advice is surfaced | source-verified | `consultationAlerts` expired list filters `specialistId === 'union_rep'` (l.1501-1508) | **Fail** for the vet (VET-107) |
| 11.14 | The alert fields are part of the typed observation contract | source-verified | `ConsultationAlert` declares `specialistId`, `specialistLabel`, `topic`, `replyState`, `lifetimeUsed`, `expiresDay`, `secondOpinion` (l.1388-1418); `AlertObservation` declares none of those (`observe.ts` l.2005-2041) | Drift – present at runtime, absent from the type (Low observation) |
| 11.15 | The reply stays visible in the prompt under alert pressure | source-verified | prompt keeps 25 ranked alerts (`providers/prompt.ts` l.221-222, l.282-289); consult alerts are medium/low severity | Risk only – the `CONSULT_REPLY_READY` notice is separately actionable and retained |

## Full trace

Night reply (`advanceConsultationNight` l.593-788) writes `suggestion`/`confidence` and a `CONSULT_REPLY_READY` notice (l.749-759). Observation (`buildObservation` → `buildObservationTail` → `observe-views.ts` l.5061) maps each record to a `ConsultationAlert`: pending (l.1463-1480), fresh advice (l.1481-1500), expired union-rep advice (l.1501-1519). Notices are projected with `noticeEnablingTool` and capped at `MAX_OBSERVED_NOTICES` with actionable notices kept first (l.5184-5234). `runTick` has no consultation-specific step; the state is updated by the finance Night system (`finance-system.ts` l.184) and observed afterwards.

## Verdict

**Partial.** The observation is rich – reply day, budget, brief quality, suggestion, confidence and a mapped notice – but the next-tool hint is wrong for two of the five vet suggestions, and a stale resolved vet reply never raises an expiry alert.
