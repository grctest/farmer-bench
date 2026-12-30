# 08 — Cancellation, penalties and failure modes

## Scope

Verify cancelling a pending consultation is non-destructive; expired or failed
replies have a defined fee/refund outcome; rejection codes (insufficient cash,
wrong phase, duplicate ID) are specific and recoverable; no path posts the fee
while dropping the advice; and guards leave cash and NAV intact.

## Evidence matrix

| Path | Behaviour | Result | Evidence class | Source |
|---|---|---|---|---|
| Cancel before arrival | record removed; refund entry (`professional_fees` credit / `cash` debit) reverses the fee | OK, `refundCents = 5000` | source-verified | `src/farmbench/engine/consultation.ts:1710-1765` |
| Cancel at/after arrival, unresolved | record removed; `losses` debit / `professional_fees` credit; cash unchanged | OK, `refundCents = 0` | source-verified | same |
| Cancel a resolved reply | rejected `PRECONDITION_FAILED`, state unchanged | pass | source-verified | `consultation.ts:1718-1722` |
| Cancel unknown id | `NOT_FOUND`, state unchanged | pass | source-verified | `consultation.ts:1714-1717` |
| Cancel notice | `CONSULTATION_CANCELLED` notice with refund/forfeit text | pass | source-verified | `consultation.ts:1757-1770` |
| Insufficient cash | `INSUFFICIENT_FUNDS` before any posting; state reference returned | pass (detail dropped: URN-05) | source-verified | `consultation.ts:508-510`; `registry/consultation.ts:146-152` |
| Wrong phase | M/A/E only — dispatcher excludes night/reflection | pass | source-verified | `registry/consultation.ts:66`, `:374`; `registry-types.ts:152` |
| Duplicate requestKey / brief | `DUPLICATE_CONSULT` before posting | pass | source-verified | `consultation.ts:443-475` |
| Unknown specialist | `UNKNOWN_SPECIALIST` (via `manage_consultation`) | pass | source-verified | `consultation.ts:382-390` |
| Out-of-scope topic | `VALIDATION_ERROR` with `field: 'topic'`; state unchanged | pass (detail dropped) | source-verified | `consultation.ts:394-406` |
| Horizon-crossing request | `VALIDATION_ERROR`, no debit | pass (detail dropped) | source-verified | `consultation.ts:509-525` |
| Annual/global cap | `RECORD_CAP_EXCEEDED`, no debit | pass | source-verified | `consultation.ts:476-491` |
| Expired reply | fee already spent; `ADVICE_EXPIRED` block on payroll; no automatic refund; agent rebooks | defined | source-verified | `consultation.ts:1486-1490` |
| Fee posted without a record | impossible — the record and ledger are written in one state object | pass | source-verified | `consultation.ts:541-578` |
| Same-tick close after `close_period` | `postLedgerEntry` throws `TypeError` | **defect** | source-verified | `ledger.ts:161-168` (URN-06) |
| Failure envelope specificity | engine `data` (field/reason/arrival/duplicate id) is discarded by tool layer | **defect** | source-verified | `registry/consultation.ts:146-152`, `:412-420` (URN-05) |

## Complete trace

- **Exposed:** `manage_consultation action=cancel|status|request`,
  `consult_union_rep`.
- **Reachable:** cancel needs a retained unresolved `id`.
- **Executed:** `cancelConsultation` checks existence, resolved-ness, arrival
  day, then posts either a refund or forfeiture, removes the record, and adds
  a notice.
- **Effective:** cash returns to pre-booking level on a timely cancel;
  forfeiture preserves total expense but reclassifies professional fees to
  losses; a resolved or expired reply cannot be cancelled (freeze).
- **Observable/recoverable:** codes are specific; the cancel API returns
  `refundCents`; the notice names the outcome.
- **Settled:** two postings (booking + cancel) are balanced; no cash mint.

## Notes

- The 90-day expiry is a defined "fee already consumed" outcome: the agent must
  rebook. The identical brief is rejected for 90 days (`DUPLICATE_CONSULT`), so
  rebooking requires a reworded brief — a friction point but not a dead end.
- `cancelConsultation` reverses standing only for vet/agronomist/nutritionist;
  none is granted for `union_rep` (correct).

## Verdict

**Partially functional.** Core cancellation/refund/forfeit semantics are
correct and non-destructive; two recoverability defects remain (dropped error
detail, same-tick post after close).

## Findings

- URN-05 (Low): failure envelopes drop engine detail.
- URN-06 (Low): same-tick post after `close_period` throws.
