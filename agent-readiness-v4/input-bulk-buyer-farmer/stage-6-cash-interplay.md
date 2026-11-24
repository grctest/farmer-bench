# Stage 6 — Cash interplay (v4, seed 1)

**Works.** Bulk purchases post ledger entries and draw cash at settlement; obligations reads reach the payable wall for scheduled kinds.

**Broken.** F-10: there is still no per-lot-per-day carrying charge for input/diesel inventory in `src/farmbench/engine/credit.ts` or the Night finance passes; the only inventory treatment is the 15% forced-liquidation haircut in `src/farmbench/engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS:533` (used at `:590,619,680`). Holding bulk stock is free. F-11: `src/farmbench/engine/finance/obligations-night.ts#PAYABLE_SCHEDULED_KINDS:46-50` still contains only `contractor_booking`, `lease_payment`, `coop_capital_call` — `input_delivery`/`fuel_delivery` are absent, and orders are prepaid at purchase. There is no supplier-credit decision for the agent to make. F-12: `src/farmbench/engine/input-market.ts#inputOrdersInTransitCents:975` still has no observation caller.

**Agent impact.** The cash-vs-payable tradeoff and the cost of carrying inventory are absent, so "buy low, hold through shocks" has no modeled downside. All source-verified, runtime not re-probed; no post-v3 fix landed.
