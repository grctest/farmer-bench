# Stage 4 — Booking, lead time and capacity

**Verdict: fully functional (booking mechanics).** `requestConsultation` enforces both caps, the 12-character brief gate, the cash gate and 3-day arrival scheduling, with specific no-charge rejections and no caller path to forge a reply or skip the lag.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate | Result |
|---|---|---|---|---|
| `MAX_CONSULTATIONS = 24`, `MAX_CONSULTS_PER_SPECIALIST = 6` | `src/farmbench/engine/consultation.ts:76,78` | source-verified | Reachable | Pass |
| Total cap rejects with `RECORD_CAP_EXCEEDED` | `consultation.ts:213-216` | source-verified | Executed | Pass |
| Per-specialist cap rejects with `RECORD_CAP_EXCEEDED` | `consultation.ts:217-222` | source-verified | Executed | Pass |
| Brief ≥12 chars (`MIN_BRIEF_CHARS`) rejects with `VALIDATION_ERROR`, no charge | `consultation.ts:79-80,209-212` (return before ledger `:246`) | source-verified | Executed | Pass |
| Reply scheduled 3 days ahead | `consultation.ts:227-230` | source-verified | Executed | Pass |
| Out-of-scope topic / unknown specialist reject before charge | `consultation.ts:190-208` | source-verified | Executed | Pass |
| Insufficient funds rejects before charge | `consultation.ts:223-226` | source-verified | Executed | Pass |
| Queued reply has actionable activation path via Night and notice | `finance-system.ts:139`; `consultation.ts:333-343` (`CONSULT_REPLY_READY`) | source-verified | Observable | Pass |
| No caller can forge a reply or skip lag | reply written only in `advanceConsultationNight` (`consultation.ts:282-345`) gated by arrival (`:289-297`); no tool argument sets `suggestion`/`confidence` | source-verified | Executed | Pass |
| Booking id unique | `consultation.ts:234` (`CONSULT-${year}-${day}-${requests.length}`), length monotonic; invariant `invariants-extra.ts:1012-1015` | source-verified | Settled | Pass |

## Full trace

- **Public tool / action + exact schema.** `manage_consultation action:'request'` with `specialistId`, `topic`, `brief` (aliases `specialist_id`, `subject`, `question`); generated closed schema `tools/registry.ts:243-256`, `input-schema-fallbacks.json` `tools.manage_consultation`.
- **Registration / availability predicate.** One entry (`tools/registry/consultation.ts:17-89`), phase `M/A/E`, no `available`/`prerequisite`, so no hidden opening state, inventory, certification or cash prerequisite beyond the in-handler cash gate (`tools/registry.ts:498-517`).
- **Handler.** `tools/registry/consultation.ts:31-63`; reads args with `stringArgAny`, calls `requestConsultation(state, specialistId, topic, brief, state.clock)`. Rejection data includes `specialistId` only; no charge.
- **Engine mutation.** On success: `withConsultations` appends the record, ledger posts 15000¢, `finance.cashCents` recomputed from `accountBalanceCents` (`consultation.ts:263-274`). All rejection branches return the original `state` unchanged (`:190-226`).
- **Scheduler / Night caller.** Reply resolved by `advanceConsultationNight` in `finance-system.ts:139` on Night only.
- **Persisted state + invariants.** `assertConsultationState` checks `≤24`, unique ids, `≤6` per specialist, valid id/topic/brief/days (`invariants-extra.ts:1006-1044`), via `invariants.ts:133`.
- **Observation / alert.** Pending alert (`consultation.ts:348-369`), `CONSULT_REPLY_READY` notice (`:340`), `manage_consultation status` budget-less read (`tools/registry/consultation.ts:64-83` — does not show 24/6 usage: AGRO-005).
- **Ledger / NAV settlement.** Single debit at booking (`:246-262`); no charge on reply.
- **Exact source symbols / evidence class.** All `source-verified`; "per-specialist caps prevent free omniscience" is `committed-artifact` (`lat.md/information-programs.md:55`).
- **Named cross-checks.** `requestConsultation` `consultation.ts:183`, caps `:76,78`, `MIN_BRIEF_CHARS` `:80`, `advanceConsultationNight` `:282`.

## Gaps carried forward

- AGRO-009 (Low): invariant hardcodes 24/6 instead of importing the constants.
- AGRO-005 (Medium): budget usage not observable.
