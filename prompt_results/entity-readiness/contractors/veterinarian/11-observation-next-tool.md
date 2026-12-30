# Stage 11 — Observation and the next enabling tool

**Stage verdict:** Partially functional (source-verified; not runtime-probed).

`buildObservation` publishes the pending consult, reply day, 24/6 budget
counters, brief quality, suggestion/confidence and the `CONSULT_REPLY_READY`
notice. The next-tool field is wrong for health replies whose suggestion is
not `treat` (`VETR-03`), and the disease read referenced by the active-disease
alert is missing from `get_herd_status` (`VETR-04`).

## Evidence matrix

| Gate | Public tool/action and schema | Registration and availability | Handler and engine mutation | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|
| Observation construction | `get_observation`; `end_phase` / tick observation | `buildObservation` | Reads `state.extendedSystems.consultations.requests` and `state.notices` | Read-only | `consultationAlerts(state)` spread into `alertFanIn`; deduped/sorted; notices mapped to `NoticeObservation` | n/a | `engine/observe.ts#buildObservation`; `engine/observe-views.ts` (alert fan-in around line 7624; notices around 7748) | source-verified |
| Pending consult fields | `consultationAlerts` pending branch | phase-agnostic read | `replyState: 'pending'`, `arrivalDay`, `arrivalYearIndex`, `briefQuality`, `costCents`, `used`/`max`, `perSpecialist`/`maxPerSpecialist`, `lifetimeUsed`, `enablingTool`, `deadlineDay` | Derived from record; no mutation | Visible in observation `alerts` | n/a | `consultation.ts#consultationAlerts`; `observe-views.ts` alert fan-in | source-verified |
| Resolved advice fields | `consultationAlerts` advice branch | read | `replyState: 'ready'`, `suggestion`, `confidence`, same budget/quality/arrival fields; expired replies get `replyState: 'expired'` and `CONSULT_REPLY_EXPIRED` message | `consultationIsFresh` gates the branch by `expiresYearIndex/Day` | Visible in observation `alerts`; `manage_consultation status` gives full record | n/a | `consultation.ts#consultationAlerts`, `#consultationIsFresh` | source-verified |
| `CONSULT_REPLY_READY` notice | Night settlement | `advanceConsultationNight` | Appends `{id: NOTICE-CONSULT-<id>, code: 'CONSULT_REPLY_READY', message: '<specialist> replied to <id>'}` exactly once | `state.notices`; observation notice list (100-notice cap) | `observe-alerts.ts` maps `CONSULT_REPLY_READY → manage_consultation` | n/a | `consultation.ts#advanceConsultationNight`; `engine/observe-alerts.ts` notice enabling map | source-verified |
| Suggestion vocabulary | record and alerts | n/a | `CONSULT_SUGGESTIONS` = `investigate`, `treat`, `change_plan`, `seek_second_opinion`, `no_action`; invariant enforces membership | `assertConsultationState` | `status` and alerts carry the string | n/a | `consultation.ts#CONSULT_SUGGESTIONS`; `invariants-extra.ts#assertConsultationState` | source-verified |
| Low-confidence / conflict routing | `advanceConsultationNight` | Night | `confidence < 0.6` → `seek_second_opinion`; vet has no conflict so no conflict override; `vet` second-opinion topic is `health` | Record fields; second opinion validated | Suggestion appears in alerts/status | n/a | `consultation.ts#advanceConsultationNight`, `#SECOND_OPINION_TOPICS` | source-verified |
| Next enabling tool | `consultEnablingTool` via `consultationAlerts` and `status` | read | Currently `if (topic === 'health') return 'manage_livestock action=call_vet'` before suggestion matching | n/a | Wrong for `seek_second_opinion`/`investigate`/`no_action` | n/a | `consultation.ts#consultEnablingTool` | source-verified; **VETR-03** |
| Disease next-step visibility | `get_herd_status` vs observation | `get_herd_status` read-only | `herdStatus` has health, standstill, withdrawal, care, but no disease/quarantine | n/a | Active-disease alert names `get_herd_status`, which cannot show it | n/a | `tools/registry/foundation.ts#herdStatus`; `observe-views.ts` `herdCare`; `observe-alerts.ts` active-disease alert | source-verified; **VETR-04** |

## Trace

1. **Fan-in.** `buildObservation` calls `buildObservationTail`; `observe-views`
   spreads `consultationAlerts(state)` into `alertFanIn`, merges by id, sorts
   by priority, and returns `alerts` plus the capped `notices` list.
2. **Reply-ready notice.** When a reply resolves, `advanceConsultationNight`
   appends a `CONSULT_REPLY_READY` notice once (guard: `due` compares prior
   suggestion undefined). The observation maps the notice code to
   `manage_consultation`.
3. **Budget and quality visibility.** Each alert carries current-year
   `used`/`max`, `perSpecialist`/`maxPerSpecialist`, `lifetimeUsed`, and the
   record's `briefQuality`, `costCents`, `arrivalDay`, `arrivalYearIndex`.
4. **Wrong next tool.** The health branch of `consultEnablingTool` is a fixed
   string, so every resolved vet reply advertises
   `manage_livestock action=call_vet`. The low-confidence case in particular
   should advertise `manage_consultation action=resolve_second_opinion`, as
   the generic branches do. This is VETR-03.
5. **Herd-state bridge.** The active-disease observation alert tells the agent
   to call `get_herd_status`, but `herdStatus` has no disease/quarantine block.
   The information is present in `herdCare` (observation) and raw herd inspect;
   VETR-04 asks for it in the canonical read too.

## Findings touching this stage

- **VETR-03 (Medium)** — wrong enabling tool for health suggestions.
- **VETR-04 (Medium)** — disease state missing from `get_herd_status`.
