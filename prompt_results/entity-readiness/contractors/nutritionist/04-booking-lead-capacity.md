# 4. Booking, lead time and capacity

## Scope

Verify `requestConsultation` enforces `MAX_CONSULTATIONS = 24` and
`MAX_CONSULTS_PER_SPECIALIST = 6`, requires a brief of at least 12 characters,
and schedules the reply two days ahead through `advanceConsultationNight`.
Check exhausted budgets and short briefs reject without charge, the reply
queues with an actionable activation path, and no caller can forge a reply or
skip the lag.

## Evidence matrix

| Check | Tool / schema | Handler | Mutation | Persistence / invariant | Observation | Symbol | Evidence |
|---|---|---|---|---|---|---|---|
| Brief length gate | `manage_consultation action=request` `brief|question` | `requestConsultation` | rejects `< 12` chars | `record.brief` trimmed | alert `briefQuality` | `MIN_BRIEF_CHARS` | source-verified |
| Shared annual cap | status `requestsUsed/Max` | `requestConsultation` | counts `requestedYearIndex === clock.yearIndex` | `assertConsultationState` | `used`/`max` in alert | `MAX_CONSULTATIONS` | source-verified |
| Per-specialist annual cap | status `perSpecialistUsed` | `requestConsultation` | counts current-year `nutritionist` requests | `assertConsultationState` keyed `year:specialist` | `perSpecialist`/`maxPerSpecialist` | `MAX_CONSULTS_PER_SPECIALIST` | source-verified |
| Duplicate guard | `DUPLICATE_CONSULT` | `requestConsultation` | same specialist/topic/brief within 90 days or same `requestKey` | — | — | `requestConsultation` | source-verified |
| Lifetime retention cap | `requestsUsedLifetime` | `pruneResolvedForRetention` | retires resolved records when over 24 | `assertConsultationState` length ≤ 24 | `lifetimeUsed` | `pruneResolvedForRetention` | source-verified |
| 2-day scheduling | alert `arrivalDay` | `requestConsultation` + `addInfoDays` | arrival day | `arrivalYearIndex/Day` | pending alert | `requestConsultation` | source-verified |
| Budget exhaustion no charge | `RECORD_CAP_EXCEEDED` | `requestConsultation` | returns before ledger | state unchanged | rejection data | `requestConsultation` | source-verified |
| Short brief no charge | `VALIDATION_ERROR` | `requestConsultation` | returns before ledger | state unchanged | — | `requestConsultation` | source-verified |
| Reply activation path | `consultEnablingTool` | `advanceConsultationNight` | reply + notice | `suggestion` persisted | `CONSULT_REPLY_READY` → `manage_consultation` | `consultEnablingTool` | source-verified |
| Forgery resistance | no public writer of `suggestion` | — | only Night writes | invariant validates shape | — | `assertConsultationState` | source-verified |

## Trace

- **Booking gate order:** `requestConsultation` validates specialist id,
  topic membership, specialist topic scope, livestock requirement (nutrition),
  `trimmed.length < 12`, `> MAX_BRIEF_CHARS`, duplicate key/brief, shared
  annual cap, per-specialist annual cap, fee affordability, arrival horizon
  and retention cap — all **before** `postLedgerEntry`. Every rejection returns
  the input state unchanged (source-verified).
- **Annual vs lifetime:** counts are computed over
  `requests.filter(r => r.requestedYearIndex === clock.yearIndex)`. Records
  retained from earlier years are pruned only to stay ≤ 24 lifetime via
  `pruneResolvedForRetention`, which never retires unresolved requests.
- **Queueing:** `advanceConsultationNight` resolves only due records and emits a
  `CONSULT_REPLY_READY` notice (enabling tool `manage_consultation`) plus a
  `consult:<id>:advice` alert with the next tool. The activation path is the
  registered tool/action named by `consultEnablingTool` (subject to NUTR-01).
- **No skip:** the reply cannot be written by a caller; `apply_advice`,
  `cancel`, `status` cannot set `suggestion`; `resolve_second_opinion` cannot
  create a suggestion or confidence draw for a pending record (it refuses if
  `suggestion === undefined`).
- **No charge on rejection:** all guards return before the ledger posting; the
  unit tests (NUT-003/NUT-006/NUT-L1) assert `state.finance.cashCents` unchanged.

## Stage outcome

**Reachable / Executed: fully functional (source-verified).** Caps, brief gate
and lag enforcement are live and non-charging on rejection. The queue is the
Night reply mechanism (no scheduler work order is created, by design).
