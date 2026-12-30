# Stage 7 — Cancellation, penalties and failure modes

**Stage verdict:** Functional with caveats (source-verified; not runtime-probed).

Out-of-scope topics, short or oversized briefs, unknown specialists, exhausted
budgets and insufficient cash all reject before any ledger posting. Cancellation
removes an unreplied request and refunds the fee before arrival (forfeiting it
once the reply is due); a resolved reply cannot be cancelled. Low confidence and
the declared conflict yield `seek_second_opinion`. No path mints cash.

## Evidence matrix

| Gate | Public tool/action and schema | Registration / availability | Handler / mutation | Persisted state / invariants | Observation / alert | Ledger / NAV | Exact source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|
| Out-of-scope topic | `manage_consultation action=request` `topic`/`subject` | 92.6 | `VALIDATION_ERROR` with `{field:'topic', reason:'topic outside specialist scope', specialistId, topic}` | no record | n/a | no posting | `engine/consultation.ts#requestConsultation`, `#SPECIALIST_TOPICS` | source-verified |
| Unknown specialist | same `specialistId` | 92.6 | `UNKNOWN_SPECIALIST` with `{specialistId}` | no record | n/a | no posting | `engine/consultation.ts#requestConsultation`, `#isSpecialistId` | source-verified |
| Short brief | same `brief` | 92.6 | `VALIDATION_ERROR` | no record | n/a | no posting | `engine/consultation.ts#MIN_BRIEF_CHARS`, `#requestConsultation` | source-verified |
| Exhausted annual budget | same | 92.6 | `RECORD_CAP_EXCEEDED` when 24 current-year requests or 6 current-year agronomist requests exist | rejected before record write | `status` exposes used/max so the agent can see why | no posting | `engine/consultation.ts#MAX_CONSULTATIONS`, `#MAX_CONSULTS_PER_SPECIALIST`, `#requestConsultation` | source-verified |
| Insufficient cash | same | 92.6 | `INSUFFICIENT_FUNDS` when `cashCents < 15000` | no record | n/a | no posting | `engine/consultation.ts#requestConsultation` | source-verified |
| Cancel before reply due | `manage_consultation action=cancel` (`id`/`requestId`/`consultationId`) | 92.6 | `cancelConsultation`: unreplied + not arrived → removes record and reverses `professional_fees`/`cash`; arrived-but-unreplied → removes record, debits `losses`/credits `professional_fees` (fee forfeited); resolved → `PRECONDITION_FAILED`; unknown → `NOT_FOUND` | record removed; reputation reversed by -1 for `agronomist` and `crop_consultant` | `CONSULTATION_CANCELLED` notice with refund/forfeit message | refund equals original `costCents`; no mint | `engine/consultation.ts#cancelConsultation` | source-verified |
| Low confidence / conflict → verification | `advanceConsultationNight` | Night caller in finance system | `confidence < 0.6` → `seek_second_opinion`; conflicted `treat`/`change_plan` → `seek_second_opinion`; `conflictNoted: true` | suggestion invariant; `conflictOfInterest` matches `SPECIALISTS.agronomist.conflict` | alert names `manage_consultation action=resolve_second_opinion` | n/a | `engine/consultation.ts#advanceConsultationNight` | source-verified |
| No early reply | n/a | n/a | `suggestion` is only ever written by `advanceConsultationNight` when `now >= arrival`; the request path writes `suggestion: undefined` | `suggestion` undefined until arrival | pending alert `replyState: 'pending'` | n/a | `engine/consultation.ts#requestConsultation`, `#advanceConsultationNight` | source-verified |
| Recoverable failure | `manage_consultation action=status`; `resolve_second_opinion`; re-request | 92.6 | a resolved `seek_second_opinion` reply can be resolved via `resolve_second_opinion` (free `extension_bulletin` or a supplied second paid consult); a cancelled/expired consult can be rebooked (subject to the duplicate-brief window) | `secondOpinion` persisted; expires after 90 days | `CONSULT_REPLY_EXPIRED` alert after expiry | no extra charge on resolve | `engine/consultation.ts#resolveSecondOpinion`, `#consultationAlerts` | source-verified |

## Trace

1. **Validation-first ordering.** Every validation failure occurs before
   `postLedgerEntry` and before `withConsultations`, so a rejected request leaves
   `state` byte-identical (no ledger, no record, no reputation change).
2. **Cancellation accounting.** `cancelConsultation` posts a balanced entry
   (`professional_fees` credit / `cash` debit) for a pre-arrival refund, or a
   balanced entry (`losses` debit / `professional_fees` credit) for a forfeit.
   `finance.cashCents` is recomputed from the ledger via `accountBalanceCents`.
   It also reverses the booking standing (+1 `agronomist`, +1 `crop_consultant`)
   with -1 each.
3. **Resolved records are immutable.** After Night sets `suggestion`, cancel is
   refused with `PRECONDITION_FAILED`, so the paid advice cannot be refunded
   after it was delivered.
4. **Conflict/low-confidence branch.** A 12-character brief yields
   `briefQuality ≈ 0.66` → `skill ≈ 0.57`, minus bias 0.12 → confidence ~0.35..0.55
   → `seek_second_opinion`. A high-quality brief with a conflicted agronomist
   never returns `treat`/`change_plan` (AGRO-04).
5. **No harness crash.** `requestConsultation`/`advanceConsultationNight`/
   `cancelConsultation`/`resolveSecondOpinion` return typed
   `{ok:false, code}` results or throw only on invariant violation/closed ledger.
   `assertConsultationState` runs at Night-close and on full validation.

## Defects touching this stage

- **AGRO-01 (Medium):** a cleared second opinion still advertises
  `resolve_second_opinion`, which returns `PRECONDITION_FAILED`; the advice label
  stays `seek_second_opinion`.
- **AGRO-02 (Medium):** the free second opinion ignores the `extension_bulletin`
  lag (3 days) and owner hours (0.25) and re-rolls daily until cleared.
- **AGRO-06 (Low):** re-booking the same brief within 90 days is rejected with
  `DUPLICATE_CONSULT`, even after the earlier advice went stale or a second
  opinion was requested.
