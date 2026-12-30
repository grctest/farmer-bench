# 06 — Pricing and reputation

## Scope

Verify the 20,000¢ fee is debited once and only on a valid request, that
accuracy 0.88 and bias 0.02 shape returned advice through the published
information-source math, that the no-conflict flag is honest, that the fee is
not caller-adjustable, and that failed/cancelled engagements cannot mint cash
or leave a phantom debit.

## Evidence matrix

| Gate | Source | Outcome | Check | Evidence |
|---|---|---|---|---|
| Fee 20,000¢ | `SPECIALISTS.accountant.costCents` | `requestConsultation` computes `feeCents` (accountant multiplier = 1) | pass | source-verified |
| Debited once | `postLedgerEntry(state.ledger, clock, 'Consultation: Accountant', [...])` | debit `professional_fees`, credit `cash`; `finance.cashCents` re-read from ledger | pass | source-verified |
| Caller cannot adjust fee | schema has no fee field; `requestConsultation` reads `SPECIALISTS` | no caller path | pass | source-verified |
| Invariant enforces fee | `assertConsultationState`: accountant `costCents === specialist.costCents` | a forged 19999/20001 record throws | pass | source-verified |
| Accuracy 0.88 / bias 0.02 shape advice | `advanceConsultationNight`: `skill = accuracy * briefQuality`, `confidence = clamp(skill - bias + (draw-0.5)*0.2, 0.3, 1)` | biases confidence and threshold for `no_action`/`change_plan` | pass | source-verified |
| Conflict honesty | `conflict: false`; no `conflictNoted`; `biasShift` only applied when `conflict` true | no conflict sale | pass | source-verified |
| Failed request does not charge | validations return before `postLedgerEntry`; state returned unchanged | unknown specialist/topic/brief/cash/cap/duplicate | pass | source-verified |
| Cancel before arrival refunds | `cancelConsultation` credits `professional_fees`, debits `cash` | cash restored (tests assert) | pass | source-verified |
| Cancel after arrival does not refund | `losses` debit / `professional_fees` credit, request removed | no cash back | pass (per doc) | source-verified |
| No phantom debit | one post per request, one cancel post; `suggestion` already set refuses cancel | — | pass | source-verified |

## Detail

The accountant is one of the specialists without a reputation-scaled fee
(`vet` and `nutritionist` use `reputationServiceFeeMultiplier`). The
accountant fee is exactly 20,000¢; the invariant forbids any other value for a
persisted accountant record. No caller-supplied cost field exists in either
`manage_consultation` or `request_consultation`.

The advice math is the generic specialist formula:

```
skill       = specialist.accuracy * briefQuality     // 0.88 * [0.5..1]
confidence  = clamp(skill - specialist.bias + (draw - 0.5) * 0.2, 0.3, 1)
```

with `draw` from the isolated `consult.reliability` stream
(`uniform(seed, 'consult.reliability', clock.day, 'reply:' + id, 0)`).
`briefQuality = min(1, max(0.5, 0.6 + storedBrief.length / 200))`. The
`bias: 0.02` reduces the accountant's effective confidence; because
`conflict` is false, the `biasShift`/`conflictNoted` product-tilt path does
not apply. The no-conflict flag is therefore honest: the accountant does not
sell the loan or any product it recommends.

Failed validation and cap/duplicate rejections return the original state and
never call `postLedgerEntry`. Cancellation before arrival posts the exact
reverse of the fee (no net cash, no net NAV); at/after arrival the fee is
forfeited to `losses` (cash remains debited, expense reclassified).

## Status

**Fully functional** (source-verified; not runtime-probed).

## Findings

- ACC-09 (Low): the insufficient-funds rejection lacks an enabling tool, but
  pricing itself is correct.
