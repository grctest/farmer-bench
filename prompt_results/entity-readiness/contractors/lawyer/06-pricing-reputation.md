# 06 — Pricing and reputation

**Stage result: Fully functional** (source-verified; one low-severity modelling note).

The 30,000¢ fee is a catalog constant, debited once on a valid request and never caller-adjustable. The accuracy and bias constants shape the reply confidence (a low draw degrades the answer). The `conflict: false` flag is honest: the lawyer has no conflicted-interest path and sells no contract product. Cancellation and failure paths never mint cash.

## Evidence matrix

| Check | Result | Evidence class | Source |
|---|---|---|---|
| Fee is 30,000¢ | `SPECIALISTS.lawyer.costCents = 30_000` | source-verified | `src/farmbench/engine/consultation.ts:75` |
| Fee debits once | one `postLedgerEntry` per booking; no `onceKey` needed because the handler runs once per accepted call | source-verified | `src/farmbench/engine/consultation.ts:559`; `src/farmbench/engine/ledger.ts:150` |
| Cash unchanged on reject | all validation returns happen before `postLedgerEntry` | source-verified | `src/farmbench/engine/consultation.ts:379`–`:540` |
| Fee not caller-adjustable | `costCents`/`lagDays`/`accuracy` are not read from args; the value comes only from `SPECIALISTS`; `assertConsultationState` requires exact equality with the catalog for the lawyer | source-verified | `src/farmbench/engine/consultation.ts:502`; `src/farmbench/engine/state/invariants-extra.ts:1805` || No standing multiplier for the lawyer | `feeMultiplier` is 1 for every specialist except vet and nutritionist | source-verified | `src/farmbench/engine/consultation.ts:502` |
| Accuracy shapes quality | `skill = accuracy * briefQuality`; confidence falls with lower accuracy | source-verified | `src/farmbench/engine/consultation.ts:657`, `:659` |
| Bias shapes quality | confidence subtracts `specialist.bias`; for the lawyer this lowers the mean by 0.03 (see note) | source-verified | `src/farmbench/engine/consultation.ts:659` |
| Bias tilt for conflict | the suggestion draw is shifted only when `specialist.conflict === true`; the lawyer is `false`, so no tilt | source-verified | `src/farmbench/engine/consultation.ts:671` |
| No-conflict honest | no other path sells a contract to the farmer or to the lawyer, and the lawyer has no `COUNTERPARTY` entry | source-verified | `src/farmbench/engine/reputation.ts:16`; `src/farmbench/engine/consultation.ts:75` |
| Cancellation/failure never mint | refund reverses the exact fee (`professional_fees` credit / `cash` debit); post-arrival cancel reclassifies to `losses` with no cash leg; neither can exceed the fee | source-verified | `src/farmbench/engine/consultation.ts:1710` |
| Accuracy means | a full brief (quality 1.0) yields confidence 0.71–0.91, i.e. a mean of 0.81, not the published 0.84 | source-verified | `src/farmbench/engine/consultation.ts:659` |

## Complete trace

- **Exposed:** status readout and tool description publish the fee, lag, accuracy, bias and conflict posture.
- **Reachable:** the lawyer is bookable whenever cash ≥ 30,000.
- **Executed:** `requestConsultation` computes `feeCents = max(1, round(30000 * 1)) = 30000` from `SPECIALISTS`, then posts `{professional_fees: debit 30000, cash: credit 30000}`.
- **Engine mutation:** ledger + `finance.cashCents`. The reply confidence is `clamp(0.3, 1, round3((0.84 * briefQuality − 0.03 + (draw − 0.5) * 0.2)))`.
- **Effective:** confidence drives `contractReviewVerdict`; a low confidence (< 0.60) turns into `seek_second_opinion` → `blocked`.
- **Observable:** `status` reports `costCents`, `conflictOfInterest: false`, `confidence`, `suggestion`, `expiresDay`.
- **Settled/durable:** the fee is already on the ledger; the record persists.

## Note (LAW-15, Low)

The confidence formula subtracts `specialist.bias` for **every** specialist, including no-conflict ones. For the lawyer the effective mean is 0.84 − 0.03 = 0.81, so the published 0.84 accuracy is not the mean confidence of a good brief. This is a modelling/documentation mismatch rather than a money or gate bug. Proposed fix: subtract bias only for conflicted specialists, or document that bias is a confidence penalty for all sources.

## Verdict

Pricing, one-time debit, non-adjustability, accuracy/bias shaping and the no-conflict posture are correct. **Fully functional.**
