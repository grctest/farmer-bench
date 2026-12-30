# 05 — Booking, lead time and capacity

## Scope

Verify one trackable consultation per request, that the Night pass is the
scheduler that counts down to a ready reply, that the reply becomes available
at exactly the 5th night, that integer day arithmetic and unique IDs hold, and
that duplicates/idempotency/shared caps cannot double-book or double-bill.

## Evidence matrix

| Gate | Source | Outcome | Check | Evidence |
|---|---|---|---|---|
| One record per request | `requestConsultation` builds one `ConsultationRecord` | appended to `extendedSystems.consultations.requests` | pass | source-verified |
| Night countdown | `advanceConsultationNight` called by `createFinanceSystem` (night-gated) | oldest pending resolved when `now >= arrivalYearIndex*365+arrivalDay` | pass | source-verified |
| Exactly the 5th night | `addInfoDays({...}, 5)`; `now` absolute-day compare | request day D resolves on night of day D+5; not before | pass | source-verified |
| Integer day arithmetic | `yearIndex * 365 + day`; `addInfoDays` rejects non-integers | safe integer check via `assertClock` and `addInfoDays` | pass | source-verified |
| Unique IDs | `CONSULT-${year}-${day}-${suffix}` with `usedIds` set | unique within retained records | pass | source-verified |
| `requestKey` idempotency | `requests.some(item => item.requestKey === requestKey)` | `DUPLICATE_CONSULT`, state unchanged | pass | source-verified |
| Duplicate brief window | same specialist/topic/brief within 90 days | `DUPLICATE_CONSULT` | pass | source-verified |
| Shared annual cap | 24 requests/year | `RECORD_CAP_EXCEEDED`, no charge | pass | source-verified |
| Per-specialist cap | 6 per specialist per year | `RECORD_CAP_EXCEEDED`, no charge | pass | source-verified |
| Shared specialist queue | no queue/work order model | no double-booking possible; capacity is the 6/year cap only | pass (by design) | source-verified |
| Retention pruning | `pruneResolvedForRetention` never drops pending | picks stale/consumed first, keeps deliverables last | pass | source-verified |

## Detail

There is no work-order or capacity queue for specialists: each paid request is
an independent record and the only capacity model is the budget
(`MAX_CONSULTATIONS = 24` per year globally,
`MAX_CONSULTS_PER_SPECIALIST = 6` per year). A request cannot "double-book" a
single slot because none exists; two identical bookings are blocked by the
request-key and brief-duplicate checks.

The countdown is not a stored counter; it is derived:

- `requestConsultation` stores `arrivalYearIndex`, `arrivalDay` from
  `addInfoDays(clock, 5)`;
- `advanceConsultationNight` resolves a record exactly when
  `clock.yearIndex * 365 + clock.day` reaches that arrival, and `changed`
  prevents re-resolution.

Therefore the earliest possible `suggestion` write is the Night pass on day
D+5 (i.e. the 5th night after the request), and the record is not resolvable
before that. There is no caller-supplied completion day in the schema.

IDs: the prefix is `CONSULT-${year}-${day}-`; suffix starts at
`retained.length` and increments past any used ID in the retained set.
`assertConsultationState` additionally enforces unique IDs across the
collection. `pruneResolvedForRetention` only considers records with a
` suggestion !== undefined` and never prunes a pending request; so a retained
projection artifact is not lost while pending.

## Status

**Fully functional** (source-verified; not runtime-probed).

## Findings

- ACC-06 (Medium) covers duplicate-brief blockage after a low-quality reply,
  which is a recovery friction rather than a booking defect.
