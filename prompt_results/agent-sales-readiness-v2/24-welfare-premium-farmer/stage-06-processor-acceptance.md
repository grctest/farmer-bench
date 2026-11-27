# Stage 6: Processor acceptance

**Auditor question.** Check processorDeliveryAcceptance; does a low score reject or reprice a load?

## Design claim

The processor gate should reject substandard loads and price accepted loads consistently.

## Source-verified evidence

`processorDeliveryAcceptance` (`livestock-processing.ts:738-778`) returns `accepted`, `reasons`, `nextSlotDay`, `grade` and `priceMultiplier = 1 + welfarePremium - weightPenalty`. In `tools/registry/markets.ts#send_to_processing` the accepted payout is `payoutPerHead * transportOutcome.effectiveHead * transportOutcome.payoutMultiplier * processorStanding.priceMultiplier` (`:1339-1347`); `deliveryAcceptance.priceMultiplier` is only echoed in `data` (`:1430`). Because acceptance requires weight within bounds, `weightPenalty` is zero on every accepted load, so the welfare premium is not lost — it is applied once via the canonical transport settlement.

## Runtime / artifact evidence

Source-verified; helper probe `welfarePremiumMultiplier` gives the same premium used by both paths.

## Verdict

**WORKS with a maintainability caveat — two published welfare multipliers can drift if one is edited.**

## Fix

Apply or delete `deliveryAcceptance.priceMultiplier` in `send_to_processing` so one authority prices welfare.

