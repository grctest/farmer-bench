# Stage 2 - Reply

Replies arrive on the due day through the Night pass, are confidence-scored from
the published reliability model and brief quality, and never publish hidden farm
truth. The reply is advisory: it changes a bounded suggestion, a notice and
specialist standing, not cash or production directly.

## Evidence matrix

| Gate | Public tool / action + schema | Registration and availability | Handler | Engine mutation | Night / scheduler caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Executed | `manage_consultation action=status` reads replies | `consultationToolEntries` | status branch | - | `advanceConsultationNight` runs from the finance Night composer | `ConsultationRecord.confidence`, `suggestion`, `conflictNoted`, `deliverable`, `taxDeliverables`, `contractReview` | `consultationAlerts` advice rows with suggestion/confidence and enabling tool | No cash movement at reply | `src/farmbench/engine/consultation.ts#advanceConsultationNight`; `src/farmbench/engine/finance-system.ts:196` | source-verified |
| Effective (bounded) | Same | Same | Night engine only | `skill = accuracy x briefQuality`; `confidence = clamp(0.3..1, round((skill - bias + (draw-0.5)*0.2) * terms))` on the isolated `consult.reliability` stream; suggestion from `CONFIDENT_CONSULT_SUGGESTIONS`, or `seek_second_opinion` when confidence < 0.6 | Same | One resolution per record (`suggestion !== undefined` short-circuits); no hidden herd/crop truth is read into the suggestion | `NOTICE-CONSULT-<id>` `CONSULT_REPLY_READY` | Specialist standing +/-1 on settlement (`adjustReputation`) | `src/farmbench/engine/consultation.ts#advanceConsultationNight` | source-verified |
| Observable | Same | Same | Same | `consultEnablingTool` maps suggestion to a real next tool (`spray_field`, `record_crop_plan`, `scout_field`, `manage_consultation action=resolve_second_opinion`, `none`) | Same | - | Advice alert names the enabling tool and discloses conflict | - | `src/farmbench/engine/consultation.ts#consultEnablingTool`; `#consultationAlerts` | source-verified |
| Recoverable | Same | Same | Same | Stale replies (arrival + 90 days) stop gating; union-rep staleness emits an explicit `CONSULT_REPLY_EXPIRED` alert that names rebooking | Same | `expiresYearIndex`/`expiresDay`; `consultationIsFresh` uses the shared `infoNotExpired` algebra | `consult:...:expired` row | - | `src/farmbench/engine/consultation.ts#consultationIsFresh`; `#STALE_ADVICE_DAYS` | source-verified |
| Durable | Same | Same | Same | Records persist across tick and year boundary; per-specialist cap is keyed by requested year, leaving next-year headroom | Same | Invariant bounds confidence to 0..1 and suggestion to the published vocabulary | - | - | `src/farmbench/engine/state/invariants-extra.ts#assertConsultationState` | source-verified |

## Walk decision

- A bounded, confidence-scored suggestion arrives on the due day: **present**.
- It never reveals hidden farm state: **present** by construction - the reply
  reads the brief, the published model and a seeded draw only; the accountant
  deliverable reads ledger/tax state but publishes document keys, not values.
- Fully functional (advisory): **yes** (source-verified).

## Notes

- Resolution runs in the Night pass, so a same-day booking with lag 1 is read no
  earlier than the next Night; the arrival-day comparison is inclusive
  (`now < arrival` returns early).
- A reply emitted in a year-boundary crossing: `requestConsultation` rejects an
  arrival in the next year index, so a request made inside the lag window of day
  365 fails at booking rather than silently crossing the horizon.
