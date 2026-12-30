# Stage 4 — Booking, lead time and capacity

**Stage verdict:** Fully functional (source-verified; not runtime-probed).

The 24-per-year shared budget, 6-per-specialist-per-year budget, 12-character
minimum brief, 4,000-character maximum brief, 90-day duplicate-brief window,
optional `requestKey` idempotency, and 3-day arrival are all enforced in
`requestConsultation` before the ledger posting. Every rejection returns before
any charge or record. Replies are queued on the record; only
`advanceConsultationNight` can resolve them.

## Evidence matrix

| Gate | Public tool/action and schema | Registration / availability | Handler / mutation | Persisted state / invariants | Observation / alert | Ledger / NAV | Exact source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|
| Shared annual budget | `manage_consultation action=request` | `consultationToolEntries` order 92.6 | `yearRequests.length >= MAX_CONSULTATIONS` (24) → `RECORD_CAP_EXCEEDED` before fee | budget recomputed from `requestedYearIndex === clock.yearIndex`; resets on year change; records retained across years | `status` returns `requestsUsed`/`requestsMax`; alert carries `used`/`max` | no posting on rejection | `engine/consultation.ts#MAX_CONSULTATIONS`, `#requestConsultation`; `tools/registry/consultation.ts#consultationToolEntries` | source-verified |
| Per-specialist budget | same | same | `yearRequests.filter(specialistId === 'agronomist').length >= 6` → `RECORD_CAP_EXCEEDED` | `assertConsultationState` enforces the same per-`(year, specialist)` cap | `status` returns `perSpecialistUsed` and `maxPerSpecialist`; alert carries `perSpecialist`/`maxPerSpecialist` | no posting | `engine/consultation.ts#MAX_CONSULTS_PER_SPECIALIST`; `engine/state/invariants-extra.ts#assertConsultationState` | source-verified |
| Lifetime retention | internal | n/a | `pruneResolvedForRetention` retires the least useful *resolved* records before adding; `retained.length >= 24` → `RECORD_CAP_EXCEEDED`; unresolved records are never pruned | `requests.length <= 24` invariant | `status` returns `requestsUsedLifetime`; alert carries `lifetimeUsed` | n/a | `engine/consultation.ts#pruneResolvedForRetention`; `assertConsultationState` | source-verified |
| Brief minimum | request branch (`brief` or `question`) | schema requires one of them | `brief.trim().length < MIN_BRIEF_CHARS` (12) → `VALIDATION_ERROR` | no record written | n/a | no posting | `engine/consultation.ts#MIN_BRIEF_CHARS`, `#requestConsultation` | source-verified |
| Brief maximum | same | same | `trimmed.length > MAX_BRIEF_CHARS` (4,000) → `VALIDATION_ERROR` with `field`, `length`, `maxLength` | stored brief is the trimmed text; `briefQuality` graded on the retained text | `status` returns stored brief | no posting | `engine/consultation.ts#MAX_BRIEF_CHARS`, `#requestConsultation` | source-verified |
| Duplicate protection | same | same | same specialist+topic+brief within 90 days → `DUPLICATE_CONSULT`; repeated `requestKey` → `DUPLICATE_CONSULT` | requires no new record | `status` returns `requestKey` | no posting | `engine/consultation.ts#DUPLICATE_BRIEF_WINDOW_DAYS`, `#requestConsultation` | source-verified |
| Reply scheduling / queueing | `manage_consultation action=status`; `get_observation`; `advanceConsultationNight` | status phase `M/A/E`; Night caller in finance system | record stored with `suggestion: undefined`, `arrivalDay = day + 3`; `advanceConsultationNight` resolves at `now >= arrival` | `arrivalDay`/`arrivalYearIndex` persisted | pending alert has `replyState: 'pending'`, `deadlineDay: arrivalDay`, `enablingTool: 'manage_consultation action=status'`; `CONSULT_REPLY_READY` notice on resolve | no charge on reply | `engine/consultation.ts#requestConsultation`, `#advanceConsultationNight`, `#consultationAlerts`; `engine/finance-system.ts`; `engine/tick.ts#runTick` | source-verified |
| Cancellation frees capacity | `manage_consultation action=cancel` | 92.6 | `cancelConsultation` removes an unreplied record (full refund before arrival; fee forfeited once arrived) | record removed; capacity slot no longer counted | `CONSULTATION_CANCELLED` notice with refund/forfeit message | refund reverses `professional_fees`/`cash`; forfeiture debits `losses` | `engine/consultation.ts#cancelConsultation` | source-verified |
| Forge / bypass resistance | all consultation tools | closed schemas (`additionalProperties: false`); alias has request-only schema | `requestConsultation` accepts no suggestion/confidence/arrival/briefQuality; all derived in engine | invariant: fee equals `SPECIALISTS.agronomist.costCents`; `confidence` 0..1; `suggestion` membership | reply only appears after Night | n/a | `engine/consultation.ts#requestConsultation`; `engine/state/invariants-extra.ts#assertConsultationState` | source-verified |

## Trace

1. **Budget is derived, not stored.** `yearRequests` is recomputed from retained
   records matching `clock.yearIndex`; there is no mutable counter that can
   desynchronise. The per-specialist count is the same filtered set.
2. **Rejection order** in `requestConsultation`: unknown specialist →
   `CONSULT_TOPICS` membership → `SPECIALIST_TOPICS` scope → livestock
   requirement (health/nutrition only; not crop) → brief trim/min → brief max →
   `requestKey` replay → 90-day duplicate brief → shared annual cap →
   per-specialist cap → cash → arrival-year horizon → retention prune. Every
   path returns before `postLedgerEntry`.
3. **No forged reply.** `suggestion`, `confidence`, `briefQuality`, `arrivalDay`
   and `costCents` are never read from tool args; the schema rejects unknown keys
   anyway.
4. **Skipping the lag is impossible.** `advanceConsultationNight` resolves only
   when `now >= arrivalYearIndex*365 + arrivalDay`. The only earlier state
   transitions are cancellation (removes the record) and a new request.
5. **Capacity vs. cancellation.** Cancelling a pending request releases the slot
   but produces no reply, so a caller cannot chain 6 book/cancel pairs to farm
   advice. A reply that has arrived can no longer be cancelled
   (`PRECONDITION_FAILED`) — cancelling after arrival forfeits the fee and
   removes the record.
6. **Reply idempotency.** Once `suggestion` is set, the `advanceConsultationNight`
   filter skips the record, so a second Night cannot redraw or re-charge.

## Defects touching this stage

- **AGRO-06 (Low):** the 90-day duplicate-brief window (`DUPLICATE_BRIEF_WINDOW_DAYS`
  = `STALE_ADVICE_DAYS` = 90) also blocks a paid *re-ask* of the identical brief
  after a reply was used, went stale, or cleared a conflict hold. A farmer who
  wants a second paid agronomist read must rephrase the brief. See
  [findings-and-fixes.md](findings-and-fixes.md).
