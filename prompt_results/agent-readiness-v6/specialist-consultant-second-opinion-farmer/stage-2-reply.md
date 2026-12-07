# Stage 2 - Reply

A bounded, confidence-scored suggestion arrives on the due day and never reveals hidden farm state.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Pass | `manage_consultation action=status` lists confidence/suggestion/enablingTool |
| Executed | Pass | [[src/farmbench/engine/consultation.ts#advanceConsultationNight]] resolves once on/after arrival (`527-646`) |
| Effective | Pass | Confidence = accuracy * briefQuality - bias + seeded draw, bounded 0.3-1 (`555-565`) |
| No truth leak | Pass | Suggestion chosen from `CONFIDENT_CONSULT_SUGGESTIONS`; never reads hidden herd truth (`518-526`, `571-575`) |
| Conflict disclosed | Pass | `conflictNoted` written from `SPECIALISTS[id].conflict` (`639`) |
| Observable | Pass | `CONSULT_REPLY_READY` notice (`683-693`) and alert with next tool (`1366-1384`) |
| Freshness | Pass | Expiry stamped at arrival + `STALE_ADVICE_DAYS` (`435`, `1136-1153`) |

## Trace

- Engine mutation: record gains `confidence`, `suggestion`, optional `deliverable`/`taxDeliverables`, `contractReview`.
- Scheduler/Night: Night resolution.
- Observation: alert message includes suggestion and enabling tool; stale union advice gets a `CONSULT_REPLY_EXPIRED` alert (`1385-1402`).
- Ledger/NAV: none at reply.
- Source symbol: [[src/farmbench/engine/consultation.ts#advanceConsultationNight]]. Evidence class: **source-verified**.

Reply delivery is fully functional and bounded.
