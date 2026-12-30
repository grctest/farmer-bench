# 06 — Pricing and reputation

## Scope

Verify the 5,000¢ fee debits once on a valid request (cheapest specialist),
that accuracy 0.80 and bias 0.06 shape advice quality, that the conflict
posture is honest, that the fee is not caller-adjustable, and that
cancellation/failure never mints cash back or leaves a phantom debit.

## Evidence matrix

| Check | Result | Evidence class | Source |
|---|---|---|---|
| Fee = 5,000¢ | `SPECIALISTS.union_rep.costCents = 5_000`; no standing multiplier branch for `union_rep` → `feeMultiplier === 1` | source-verified | `src/farmbench/engine/consultation.ts:83-90`, `:493-507` |
| Cheapest specialist | min(25k, 15k, 12k, 20k, 30k, 5k) = 5k | source-verified | `src/farmbench/engine/consultation.ts:42-90` |
| Not caller-adjustable | schemas have no fee field; `costCents` is derived from the catalog | source-verified | `src/farmbench/tools/registry/consultation.ts:82-155`, `:371-400`; `consultation.ts:493-507` |
| Debit once, balanced | one `postLedgerEntry` on accept: `professional_fees` debit / `cash` credit both 5,000c | source-verified | `src/farmbench/engine/consultation.ts:557-576` |
| Cash reconciliation | `finance.cashCents = accountBalanceCents(ledger,'cash')` at the same write | source-verified | `src/farmbench/engine/consultation.ts:571-578` |
| Accuracy/bias applied | `skill = accuracy * briefQuality`; `confidence = clamp(0.3,1, round((skill - bias + (draw-0.5)*0.2)*1000)/1000)`; bias 0.06 subtracted | source-verified | `src/farmbench/engine/consultation.ts:652-666` |
| Conflict honest | `conflict: false`, stamped `conflictOfInterest: false`, enforced by invariant | source-verified | `src/farmbench/engine/consultation.ts:89`, `:535`; `invariants-extra.ts:1809` |
| Cancellation refund | before arrival: reverse entry (`professional_fees` credit / `cash` debit) | source-verified | `src/farmbench/engine/consultation.ts:1710-1765` |
| Cancellation forfeiture | at/after arrival day but unresolved: `losses` debit / `professional_fees` credit (no cash change) | source-verified | `src/farmbench/engine/consultation.ts:1710-1765` |
| Failed request leaves no debit | all validations return the input state before `postLedgerEntry` | source-verified | `src/farmbench/engine/consultation.ts:375-525` |
| Reputation effect | none — no `adjustReputation` for `union_rep` | source-verified | `src/farmbench/engine/consultation.ts` (search `COUNTERPARTY.`) |

## Complete trace

- **Exposed:** fee is a catalog constant, surfaced in `status.specialists[]`
  and in both descriptions.
- **Reachable:** any M/A/E request with cash ≥ 5,000.
- **Executed:** `feeMultiplier = 1` ⇒ `feeCents = 5000`;
  `state.finance.cashCents < feeCents` ⇒ `INSUFFICIENT_FUNDS` before posting.
- **Effective:** the fee reduces cash by 5,000c, and NAV by the same amount via
  `navCore`'s `cash: state.finance.cashCents`.
- **Observable:** `status` shows `costCents`; the ledger is queryable.
- **Settled:** one balanced posting; cancel reversal/forfeiture uses a second
  balanced posting without creating or destroying cash (forfeit only moves the
  expense classification).

Source-derived arithmetic:

- `briefQuality = clamp(0.5, 1, 0.6 + len/200)`; with `len = 12`,
  `briefQuality = 0.66`, `skill = 0.528`, `confidence ∈ [0.368, 0.568]` →
  almost always below 0.6 ⇒ `seek_second_opinion` (blocking).
- With `len ≥ 80`, `briefQuality = 1.0`, `skill = 0.80`,
  `confidence ∈ [0.64, 0.84]` → confident.
- So for `union_rep` (no conflict) `bias` always subtracts 0.06 from confidence
  and the action draw is unbiased (no conflict shift).

## Verdict

**Fully functional** (source-verified; not runtime-probed).

## Findings

- None at this stage. (The economic downside of the pricing model is captured
  in URN-02.)
