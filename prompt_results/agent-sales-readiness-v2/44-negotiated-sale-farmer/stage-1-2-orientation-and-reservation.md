# Stages 1-2: Orientation and Reservation

## Stage 1 — Orientation

Design intent: [[lat.md/marketing-channels]] (negotiated sale sessions), [[lat.md/community-welfare#Counterparty reputation]] (reputation shapes terms) and [[lat.md/events-markets]] (market context anchors reservation).

| Field | Trace |
|---|---|
| Public tool/action & schema | `open_negotiation` (phase `*`), tools/registry/advanced-systems.ts:324-450. Args: `profileId`/`counterpartyKind`, `subjectKind` (`input`/`output`/`lease`/`wage`), `subjectId`, `sessionId`, `counterpartyId`. |
| Registration / availability | Negotiation tool group (`negotiationToolEntries`, advanced-systems.ts:2581). |
| Handler | advanced-systems.ts:336. |
| Engine mutation | Appends a `PersistedNegotiationSession` (:426-448), seeded reservation at engine/negotiation.ts:305. |
| Scheduler/Night caller | Sessions expire via `expireNegotiationSessions` (engine/negotiation.ts:566). |
| Persisted state & invariants | `state.negotiation.sessions`. |
| Observation/alert | `publicNegotiationSessions` (advanced-systems-negotiation.ts:8-43) exposes profile, standing/relationship, offers and agreed price but **omits** `reservationPriceCents`. |
| Ledger/NAV settlement | n/a |
| Source symbol | advanced-systems.ts:324 |
| Evidence class | source-verified |

Result: the counterparty profile is visible and the reservation is hidden.

## Stage 2 — Reservation

Design intent: the reservation is derived from seed and state, never from caller input.

| Field | Trace |
|---|---|
| Public tool/action & schema | `seededReservationPriceCents({seed, sessionId, profile, subjectKind, fairPriceCents, relationshipScore, openedDay})` (engine/negotiation.ts:181-217). |
| Registration / availability | Internal. |
| Handler | Called at session creation (:305) and only when a persisted session lacks one (:400-410, :521-531). |
| Engine mutation | Stored as `session.reservationPriceCents` (:328). |
| Scheduler/Night caller | n/a |
| Persisted state & invariants | Deterministic from run seed + session id + profile + fair price + relationship. |
| Observation/alert | Redacted from agent output. |
| Ledger/NAV settlement | n/a |
| Source symbol | engine/negotiation.ts:181 |
| Evidence class | source-verified |

Caller input cannot set it: `open_negotiation` derives `fairPriceCents` from the engine mark/catalog (:356-384) and echoes caller `fairPriceCents`, `reserve`, `relationshipScore` and `bidSpreadFraction` in `ignoredArgs` (:411-425). `make_negotiation_offer` similarly ignores caller `fairPriceCents` (advanced-systems.ts:495-501, :537-541).
