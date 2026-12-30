# Stage 2 — Reply

**Verdict: Fully functional** (`source-verified`).

On the due day, Night resolves the pending consultation on the isolated
`consult.reliability` stream and writes a bounded, confidence-scored suggestion
plus a conflict disclosure and next enabling tool. No hidden farm truth is
published.

## Evidence matrix

| Gate | Claim | Evidence | Class |
|---|---|---|---|
| Exposed | `manage_consultation action=status` publishes replies | `registry/consultation.ts:242-281` | source-verified |
| Executed | Night resolves any request whose arrival day has passed | `advanceConsultationNight` `engine/consultation.ts:629-834`; due test `:644-652` | source-verified |
| Executed | Night caller is the finance system Night sequence | `engine/finance-system.ts:182` | source-verified |
| Executed | Draw comes from the isolated stream `consult.reliability` keyed by day and reply id | `engine/consultation.ts:653-660` | source-verified |
| Effective | Confidence is bounded 0.3..1 and derived from accuracy × briefQuality − bias + bounded noise | `engine/consultation.ts:661-672` | source-verified |
| Effective | Low confidence (<0.6) emits `seek_second_opinion`; conflicted crop/nutrition action replies are downgraded to `seek_second_opinion` | `engine/consultation.ts:674-690, 726-735` | source-verified |
| Effective | No hidden truth: suggestion is a function of specialist parameters + draw, not farm state (accountant deliverable derives from the agent's own ledger/tax state) | `engine/consultation.ts:648-735` | source-verified |
| Effective | Conflict is durably disclosed via `conflictNoted`; accountant produces a quality-graded deliverable; contract replies get a state-derived `contractReview` verdict | `engine/consultation.ts:700-735` | source-verified |
| Observable | `CONSULT_REPLY_READY` notice emitted per due reply; `consultationAlerts` publishes pending/ready/expired with confidence, suggestion, expiry and enabling tool | `engine/consultation.ts:748-770, 1605-1707`; `observe-views.ts:7624` | source-verified |
| Settled/durable | Resolved records persist in `extendedSystems.consultations`; expiry stamped as arrival + 90 days | `engine/consultation.ts:530-535`, `272-279`; `assertConsultationState` | source-verified |
| Repeatable | `advanceConsultationNight` returns early if nothing is due (`changed=false`) and does not re-roll a resolved reply | `engine/consultation.ts:637, 644-652, 739` | source-verified |

## Complete trace

- **Public tool / action**: `manage_consultation action=status` (read the reply),
  `consultationAlerts` via `get_observation`; reply record fields
  `confidence`, `suggestion`, `conflictOfInterest`, `conflictNoted`,
  `enablingTool`, `expiresYearIndex/Day`, `contractReview`, `deliverable`.
- **Registration / availability**: same entry as stage 1 (`M/A/E`, no predicate).
- **Handler**: status branch in `registry/consultation.ts:242-281`;
  `consultEnablingTool` (`engine/consultation.ts:1353-1387`).
- **Engine mutation**: `advanceConsultationNight` maps due records, calling
  `uniform(seed, 'consult.reliability', clock.day, 'reply:' + id, 0)`;
  writes confidence/suggestion/conflictNoted/deliverable/contractReview;
  appends notices; applies cached reputation deltas (vet/agronomist/nutritionist
  ±1); adds accountant document keys to `programsState.applications`.
- **Scheduler / Night caller**: `finance-system.ts:182`, after
  `settlementSweepsNight` and before `advanceAdviceNight`. Not a work-order
  scheduler path.
- **Persisted state / invariants**: `ConsultationRecord` (optional
  `confidence`/`suggestion`/`secondOpinion`/`deliverable`/`contractReview`);
  `assertConsultationState` checks ranges, suggestion vocabulary, deliverable
  key prefix/quality, contract-review vocabulary, expiry ordering.
- **Observation / alert**: `consultationAlerts` merged into
  `buildObservationTail` (`observe-views.ts:7624`, called from
  `observe.ts:5519`); replies also surface as `CONSULT_REPLY_READY` notices.
- **Ledger / NAV**: no ledger posting at reply; the fee was already posted at
  booking. Accountant document keys only change `programsState.applications`,
  not NAV.
- **Exact source symbols**: `advanceConsultationNight`, `consultationAlerts`,
  `consultEnablingTool`, `consultationIsFresh`, `consultationAdviceFresh`,
  `CONSULT_SUGGESTIONS`, `CONFIDENT_CONSULT_SUGGESTIONS`.
- **Evidence class**: source-verified.

## Staleness and durability

`consultationIsFresh` delegates to `infoNotExpired` (inclusive expiry day).
`consultationAlerts` separates ready (fresh) from expired records and names
`manage_consultation action=request` on the expired card. Legacy records with
no expiry remain fresh by design (`consultationIsFresh` early return), which is
a snapshot-compatibility choice, not a new-season reuse path for records booked
by this code path (all current bookings stamp expiry).

