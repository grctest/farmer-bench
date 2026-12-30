# 7. Cancellation, penalties and failure modes

## Scope

Verify an out-of-scope topic returns `VALIDATION_ERROR` with no charge, budget
exhaustion and a short brief reject with no charge, and no nutritionist path
mints cash or crashes the harness. Check low confidence or the declared
conflict yields `seek_second_opinion` rather than a confident product
recommendation, and a failed or cancelled consult is recoverable with no early
reply.

## Evidence matrix

| Check | Tool / schema | Handler | Mutation | Persistence | Observation | Ledger / NAV | Symbol | Evidence |
|---|---|---|---|---|---|---|---|---|
| Out-of-scope no charge | request | `requestConsultation` | returns before ledger | state unchanged | `VALIDATION_ERROR` | none | `requestConsultation` | source-verified |
| Short brief no charge | request | `requestConsultation` | returns before ledger | state unchanged | `VALIDATION_ERROR` | none | `requestConsultation` | source-verified |
| Budget exhaustion | request | `requestConsultation` | returns before ledger | state unchanged | `RECORD_CAP_EXCEEDED` | none | `requestConsultation` | source-verified |
| Unfunded no charge | request | `requestConsultation` | `state.finance.cashCents < fee` | state unchanged | `INSUFFICIENT_FUNDS` | none | `requestConsultation` | source-verified |
| Late-horizon reject | request | `requestConsultation` | arrival wraps year | state unchanged | `VALIDATION_ERROR` | none | `requestConsultation` | source-verified |
| Pre-arrival cancel refund | `manage_consultation action=cancel` | `cancelConsultation` | deletes record | no longer in seam | `CONSULTATION_CANCELLED` notice | `professional_fees` credit / `cash` debit | `cancelConsultation` | source-verified |
| Post-arrival cancel forfeit | cancel | `cancelConsultation` | deletes record, not refunded | — | notice says forfeited | `losses` debit / `professional_fees` credit | `cancelConsultation` | source-verified |
| Cancel reversal of standing | cancel | `cancelConsultation` | `adjustReputation(-1)` for nutritionist | persisted | — | — | `cancelConsultation` | source-verified |
| Already-replied cancel | cancel | `cancelConsultation` | refuses | state unchanged | `PRECONDITION_FAILED` | none | `cancelConsultation` | source-verified |
| Low confidence / conflict | reply | `advanceConsultationNight` | `confidence < 0.6` → `seek_second_opinion`; conflicted `treat`/`change_plan` → `seek_second_opinion` | persisted | alert | none | `advanceConsultationNight` | source-verified |
| Recovery path | cancel / rebook | `consultEnablingTool` | `ADVICE_EXPIRED` names `manage_consultation action=request` | — | alert | refund on pre-arrival cancel | `consultEnablingTool` | source-verified |
| No harness crash | all codes registered | `tool-codes.ts` `TOOL_RESULT_CODES` | — | — | `UNKNOWN_SPECIALIST`, `DUPLICATE_CONSULT`, `RECORD_CAP_EXCEEDED`, `PRECONDITION_FAILED`, `ADVICE_EXPIRED`, `SECOND_OPINION_REQUIRED`, `COPPER_RISK`, `INSUFFICIENT_INVENTORY` | — | `tool-codes.ts` | source-verified |

## Trace

- **Rejections:** every validation failure returns the input state unchanged
  before `postLedgerEntry`; the tests assert cash and reputation are unchanged
  (NUT-002 negative, NUT-003 negative, NUT-004 negative, NUT-006 negative).
- **Cancellation:** `cancelConsultation` finds the record; a record whose reply
  is due (`now >= arrival`) is forfeited (no cash return, `losses` expense
  debit + `professional_fees` credit) and removed; a pre-arrival record is
  refunded (`professional_fees` credit + `cash` debit) and removed. In both
  cases a `CONSULTATION_CANCELLED` notice records the outcome and
  `COUNTERPARTY.nutritionist` is decremented by 1, reversing the booking `+1`
  (S-02 resolved). A record already carrying a `suggestion` returns
  `PRECONDITION_FAILED` and cannot be cancelled.
- **Conflict/low-confidence rule:** `confidence < 0.6` → `seek_second_opinion`;
  a conflicted specialist's confident `treat`/`change_plan` is also rewritten to
  `seek_second_opinion`. No nutritionist reply advertises a confident product
  recommendation.
- **Recovery:** expired advice (`consultationIsFresh` false, 90 days) returns
  `ADVICE_EXPIRED` with `enablingTool: manage_consultation action=request`;
  `consultationAlerts` emits an `expired` row naming the rebooking tool.
- **Registered codes:** every code the consultation handlers return is in
  `TOOL_RESULT_CODES`; no consultation path returns an unregistered literal
  (unlike the vet report's VETR-01/VETR-02). The RNG/ledger helpers do not
  throw for valid inputs.

## Notes

- After a conflict hold, the `resolve_second_opinion` recovery succeeds, but
  the record then advertises the same `resolve_second_opinion` tool that now
  refuses (NUTR-01).
- The 90-day duplicate-brief window (NUTR-08) limits a re-ask of the identical
  brief.

## Stage outcome

**Recoverable: mostly functional (source-verified).** Rejection/refund/forfeit
paths are safe and non-charging; NUTR-01 leaves a dead-end next-tool hint and
NUTR-08 limits re-asks.
