# Stage 4 — Worst time to engage and lag consequences

**Stage verdict: Partially functional (lag enforced; lateness undefined).** The
single-night lag cannot be bypassed by a caller-supplied ready day, and late
requests cannot be backdated. However, there is no expiry or "too late" outcome
for a reply: a resolved consultation stays current forever.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| No caller-supplied ready/arrival day reaches `requestConsultation` | `src/farmbench/tools/registry/consultation.ts:31-45` (only specialistId/topic/brief read); `src/farmbench/engine/consultation.ts:183-189` (signature) | source-verified |
| Arrival is derived solely from the clock and `SPECIALISTS[id].lagDays` | `consultation.ts:223-230` | source-verified |
| `advanceConsultationNight` compares absolute days and never backdates | `consultation.ts:289-297` | source-verified |
| Night phase is non-interactive; mutations rejected with `PHASE_NOT_ALLOWED` | `src/farmbench/runner/dispatcher.ts:1014-1035`; `lat.md/simulation.md:11` | source-verified / committed-artifact |
| `manage_consultation` phase `M/A/E` means no Night booking through the tool | `registry/consultation.ts:24`; `src/farmbench/tools/registry-types.ts:118-126` | source-verified |
| Reply records carry no expiry/freshness field | `consultation.ts:121-141` (`ConsultationRecord`) | source-verified |
| Year-boundary rollover is integer-safe | `src/farmbench/engine/info-state.ts:196-205` | source-verified |

## Full trace

- **Public tool/action + exact schema.** `manage_consultation{action:'request',
  specialistId, topic, brief}`; schema keys as stage 1. No `readyDay`,
  `arrivalDay`, `lagDays`, `day` or `yearIndex` argument is admitted by the
  handler or present in the schema. `result.data.arrivalDay` is output-only.
- **Registration / availability predicate.** `phase:'M/A/E'`; the Night
  dispatcher rejects non-read mutations (`dispatcher.ts:1014-1035`), so a
  request cannot be filed at Night to dodge the lag. A request filed in the
  evening of day *d* still waits until Night of day *d+1*.
- **Handler.** `registry/consultation.ts:31-63`.
- **Engine mutation.** `requestConsultation` records `requestedYearIndex`,
  `requestedDay`, `arrivalYearIndex`, `arrivalDay` from the authoritative clock
  (`consultation.ts:239-242`). There is no code path that writes an earlier
  arrival than `clock + lagDays`.
- **Scheduler / Night caller.** `advanceConsultationNight` resolves when
  `clock.yearIndex*365 + clock.day >= arrivalYearIndex*365 + arrivalDay`
  (`consultation.ts:289-295`) and refuses already-resolved records
  (`:292-294`). It is idempotent: a second Night pass sees `suggestion !==
  undefined` and skips the record, so no second notice or draw occurs
  (`:291-297`, `:325`).
- **Persisted state + invariants.** Absolute-day representation survives the
  year boundary (`info-state.ts:200-204`); `assertConsultationState` bounds both
  day pairs to 1..365 (`invariants-extra.ts:1027-1030`).
- **Observation / alert.** A request that misses its intended decision stays
  visible as `medium` severity once arrived (`consultation.ts:358-368`) and a
  `CONSULT_REPLY_READY` notice is emitted once (`:335-342`).
- **Ledger / NAV settlement.** The fee is charged at request time whether or not
  the reply is useful (`consultation.ts:246-271`); no refund path exists on a
  late or missed decision.
- **Exact source symbols.** `requestConsultation` (`consultation.ts:183`),
  `advanceConsultationNight` (`consultation.ts:282`), `addInfoDays`
  (`info-state.ts:196`), `invokeToolCore` night guard (`dispatcher.ts:881,1014`),
  `isToolAvailableInPhase` (`registry-types.ts:118`).

## Findings referenced

- **M-4** — a resolved reply has no freshness/expiry, so "too late" has no
  defined outcome; advice can be treated as current indefinitely.
- **M-1** — no cancellation/refund when the lag makes the engagement useless.
- **H-2** — the missed decision cannot be detected because no consumer gate
  reads the reply.
