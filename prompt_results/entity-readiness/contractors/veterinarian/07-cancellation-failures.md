# Stage 7 — Cancellation, penalties and failure modes

**Stage verdict:** Partially functional (source-verified; not runtime-probed).

Cancellation is a working recovery path with a refund before arrival and a
documented forfeiture after arrival; all of the request-side failures reject
without charging. Two guard paths still fault at the dispatcher (`VETR-01`,
`VETR-02`).

## Evidence matrix

| Gate | Public tool/action and schema | Registration and availability | Handler and engine mutation | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|
| Pre-arrival cancel | `manage_consultation action=cancel` (`id`/`requestId`/`consultationId`) | Same tool entry; alias `request_consultation` cannot cancel | `cancelConsultation` finds an unreplied record; `refundable = !arrived && costCents > 0`; deletes the record | Record removed; `vet` standing reverted by −1 | `CONSULTATION_CANCELLED` notice, message includes `refund Xc` | `postLedgerEntry` credit `professional_fees`, debit `cash` for the full recorded fee | `consultation.ts#cancelConsultation` | source-verified |
| Post-arrival cancel | same | same | `arrived = now >= arrival`; record is unreplied but past arrival → forfeiture | Record removed; `vet` standing reverted by −1 | `CONSULTATION_CANCELLED` notice, message includes `fee Xc forfeited` | `losses` debit, `professional_fees` credit (cash stays net of original charge) | `consultation.ts#cancelConsultation` | source-verified |
| Resolved/unknown cancel | same | same | `suggestion !== undefined` → `PRECONDITION_FAILED`; unknown id → `NOT_FOUND` | State unchanged | n/a | none | `consultation.ts#cancelConsultation` | source-verified |
| Out-of-scope topic | `manage_consultation action=request` | phase `M/A/E` | `topic` outside `SPECIALIST_TOPICS.vet` → `VALIDATION_ERROR` | No record | n/a | none | `consultation.ts#requestConsultation` | source-verified |
| Too-short brief | same | same | trim length < 12 → `VALIDATION_ERROR` | No record | n/a | none | `consultation.ts#MIN_BRIEF_CHARS`, `#requestConsultation` | source-verified |
| Budget exhaustion | same | same | annual 24 / per-specialist 6 guard → `RECORD_CAP_EXCEEDED` | No record | status shows counters | none | `consultation.ts#MAX_CONSULTATIONS`, `#MAX_CONSULTS_PER_SPECIALIST`, `#requestConsultation` | source-verified |
| Insufficient cash | same | same | `cashCents < feeCents` → `INSUFFICIENT_FUNDS` | No record | n/a | none | `consultation.ts#requestConsultation` | source-verified |
| No conflict of interest | `SPECIALISTS.vet.conflict === false` | n/a | Low confidence (`< 0.6`) produces `seek_second_opinion`; no conflict-driven redirect; `conflictOfInterest` is always false | Record stores `conflictOfInterest: false`; no `conflictNoted` | n/a | n/a | `consultation.ts#SPECIALISTS`, `#advanceConsultationNight` | source-verified |
| Second-opinion recovery | `manage_consultation action=resolve_second_opinion` (`id`, optional `secondId`) | Same tool entry | `SECOND_OPINION_TOPICS.vet = 'health'`; resolves a free `extension_bulletin` view or a paid second reply; writes `secondOpinion` | `ConsultationRecord.secondOpinion`; invariant validates it | Result includes `cleared`, `confidence`, `sourceIds` | No extra charge | `consultation.ts#SECOND_OPINION_TOPICS`, `#resolveSecondOpinion` | source-verified |
| No early reply | Night only | `advanceConsultationNight` in finance system | `now < arrival` → returns record unchanged | Suggestion absent until arrival | `replyState: 'pending'` | none | `consultation.ts#advanceConsultationNight` | source-verified |
| Guard faults | `manage_livestock action=call_vet`; `run_herd_diagnostic` | phase `M/A/E` | Reportable-disease guard returns unregistered `REPORTABLE_DISEASE_HOLD`; diagnostic guards return unregistered `CERT_REQUIRED` / `TASK_NOT_DUE` | State unchanged, but dispatcher emits `HARNESS_ERROR` | Enabling tool/next-due data lost in the harness envelope | none | `engine/livestock/call-vet.ts#callVetLivestock`; `engine/herd-health-programme.ts#runHealthDiagnostic`; `runner/dispatcher.ts#invokeToolCore` | source-verified; **VETR-01**, **VETR-02** |

## Trace

1. **Cancel path.** `manage_consultation action=cancel` → `cancelConsultation`.
   The ledger is posted only if the recorded fee > 0. Pre-arrival refunds
   exactly the recorded `costCents` (which may include the standing multiplier).
   Post-arrival moves the already-expensed professional fee to `losses` — no
   new cash movement, but a visible forfeiture.
2. **Standing reversal.** Both cancel branches call `adjustReputation(...,
   COUNTERPARTY.vet, -1, 'consultation cancelled', state.clock)`, mirroring the
   `+1` applied when booking (`S-02` resolved).
3. **No early reply.** The only writer of a reply is the Night function, and
   it checks the absolute arrival day first.
4. **Failure safety.** Request-side failures return the original `state`
   reference unchanged (no ledger, no record). Cancel of unknown/resolved
   records returns without mutation.
5. **Remaining defects.** `call_vet` and `run_herd_diagnostic` return strings
   the dispatcher does not know. The engine itself stays clean, but a
   provider-visible call will report a harness error and mark the attempt.

## Findings touching this stage

- **VETR-01 (High)** — unregistered `REPORTABLE_DISEASE_HOLD`.
- **VETR-02 (High)** — unregistered `CERT_REQUIRED` and `TASK_NOT_DUE`.
