# Stage 4: Penalty band

**Auditor question.** Check that a score below 50 applies a real penalty at settlement, not just a label.

## Design claim

A poor-welfare herd should realize less cash than a compliant one.

## Source-verified evidence

`welfarePremiumMultiplier` returns <1 for scores below 50 (`livestock-welfare.ts:70-75`); that value reaches `baseRevenueCents` in `registry-livestock-sales.ts:975` and the processor payout through `processorTransportSettlement` (`livestock-processing.ts:818-840`). The sale payload reports `welfareScore` and `welfareMultiplier` (`registry-livestock-sales.ts:1277`), so the dockage is auditable at settlement.

## Runtime / artifact evidence

Pure-helper probe: score 40 → 0.98 (a 2% cash cut); score 0 → 0.9. Not a dispatcher-observed sale.

## Verdict

**WORKS — real cash penalty with a published audit trail.**

## Fix

None.

