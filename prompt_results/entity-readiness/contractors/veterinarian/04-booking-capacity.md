# Stage 4 — Booking, lead time and capacity

**Stage verdict:** Fully functional (source-verified; not runtime-probed).

The annual 24-consultation budget, 6-per-specialist budget, 12-character brief
gate and 2-day arrival are enforced in `requestConsultation` before any ledger
posting. Rejections are specific and leave state unchanged. The reply is
queued on the record and resolved only by `advanceConsultationNight`.

## Evidence matrix

| Gate | Public tool/action and schema | Registration and availability | Handler and engine mutation | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|
| Shared annual budget | `manage_consultation action=request` | `consultationToolEntries` order 92.6 | `yearRequests.length >= MAX_CONSULTATIONS` → `RECORD_CAP_EXCEEDED` before fee | `requestedYearIndex` is the budget window; cap resets on year change | `status` publishes `requestsUsed`/`requestsMax`; alerts carry `used`/`max` | No posting on rejection | `consultation.ts#MAX_CONSULTATIONS`, `#requestConsultation`; `tools/registry/consultation.ts#consultationToolEntries` | source-verified |
| Per-specialist budget | same | same | `yearRequests.filter(specialistId === 'vet').length >= MAX_CONSULTS_PER_SPECIALIST` → `RECORD_CAP_EXCEEDED` before fee | `assertConsultationState` enforces the same per-`(year, specialist)` cap | `status` publishes `perSpecialistUsed` and `maxPerSpecialist`; alerts carry `perSpecialist` | No posting on rejection | `consultation.ts#MAX_CONSULTS_PER_SPECIALIST`, `#requestConsultation`; `state/invariants-extra.ts#assertConsultationState` | source-verified |
| Lifetime retention cap | n/a (internal) | n/a | `pruneResolvedForRetention` retires old resolved records before adding; `retained.length >= MAX_CONSULTATIONS` → `RECORD_CAP_EXCEEDED` | `requests.length <= 24` enforced by invariant | `status` publishes `requestsUsedLifetime` | n/a | `consultation.ts#pruneResolvedForRetention`, `#MAX_CONSULTATIONS`; `invariants-extra.ts#assertConsultationState` | source-verified |
| Brief minimum | `manage_consultation` request branch (`brief` or `question`) | Schema requires one of `brief`/`question` | `trimmed.length < MIN_BRIEF_CHARS` → `VALIDATION_ERROR` | No record written | n/a | No posting | `consultation.ts#MIN_BRIEF_CHARS`, `#requestConsultation` | source-verified |
| Brief maximum | same | same | `trimmed.length > MAX_BRIEF_CHARS` (4,000) → `VALIDATION_ERROR` with `field`, `length`, `maxLength` | Retained brief is trimmed and bounded | `status` returns stored brief | No posting | `consultation.ts#MAX_BRIEF_CHARS`, `#requestConsultation` | source-verified |
| Duplicate protection | same | same | Same specialist/topic/brief within 90 days → `DUPLICATE_CONSULT`; `requestKey` replay → `DUPLICATE_CONSULT` | Requires no new record | `status` exposes `requestKey` | No posting | `consultation.ts#DUPLICATE_BRIEF_WINDOW_DAYS`, `#requestConsultation` | source-verified |
| Queueing and activation | `manage_consultation action=status`; `get_observation` | status is phase `M/A/E`, alerts arrive through observation | Record persists with `suggestion: undefined`; Night can only read it; the next actionable tool is exposed by `consultEnablingTool` | Pending alert `replyState: 'pending'`, `deadlineDay = arrivalDay` | `CONSULT_REPLY_READY` notice on resolution | No fee at reply | `consultation.ts#consultationAlerts`, `#advanceConsultationNight`; `observe-views.ts` alert fan-in | source-verified |
| Forge / bypass resistance | all consultation tools | Only `request`, `status`, `cancel`, `apply_advice`, `resolve_second_opinion` actions exist | `requestConsultation` accepts no suggestion/confidence/arrival; `resolveSecondOpinion` writes only `secondOpinion` on an already resolved record | Invariant checks `confidence` 0..1 and suggestion membership | Reply only appears after Night | n/a | `consultation.ts#requestConsultation`, `#resolveSecondOpinion`; `invariants-extra.ts#assertConsultationState` | source-verified |

## Trace

1. **Counters are derived, not pooled state.** The budget is recomputed from
   retained records matching `clock.yearIndex`; there is no separate counter to
   desynchronise.
2. **Rejection order.** validation (specialist → topic → herd presence → brief
   length → brief max) → duplicate key/brief → annual budget → per-specialist
   budget → fee multiplier/cash → arrival year → retention pruning. Every
   rejection returns before `postLedgerEntry`, so a rejected booking can never
   charge or partially write state.
3. **Cancellation and capacity.** `cancelConsultation` removes the record, so
   a cancelled request no longer consumes the annual/per-specialist slot. This
   cannot be used to obtain more than 6 replies per year, because only
   retained records can resolve; a cancelled request produces no reply and
   gives back the fee.
4. **Boundary behaviour.** Attempting a 25th annual consult or 7th vet consult
   returns the same generic `RECORD_CAP_EXCEEDED` code; callers can read
   `requestsUsed`/`perSpecialistUsed` from `status` to identify the exhausted
   budget.
5. **No forge path.** A caller cannot set `suggestion`, `confidence`,
   `arrivalDay`, or `briefQuality`; all are derived in the engine.

## Findings touching this stage

- None.
