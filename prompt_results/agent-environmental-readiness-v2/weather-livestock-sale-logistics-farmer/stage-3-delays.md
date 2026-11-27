# Stage 3 — Delays

**Question:** do missed pickups reschedule and settle timing?

**Source-verified mechanics (`src/farmbench/engine/livestock.ts:644-669`):**
- On a miss, `pickupMisses += 1`; `reducedAmount = max(0, round(amount × (1 - penaltyPct/100)))`.
- `rescheduledOrdinal = dueOrdinal + 3`; the item's `dueYearIndex`/`dueDay` advance by three days (year-safe arithmetic) and `amountCents` is replaced with the reduced amount.
- A `PROCESSOR_PICKUP_MISSED` notice is pushed with the seeded reason and the applied penalty percent.
- `src/farmbench/engine/market-system.ts#settleDueProcessing` (`:859-895`) collects due `kind: 'processing'` items: `settleProcessingItems` posts `cash` debit / `receivables` credit for `amountCents`, so the rescheduled *reduced* amount is what eventually pays.
- `src/farmbench/engine/observe-alerts.ts:2272` maps the missed-pickup notice code to enabling tool `sell_product`; `livestock.ts:699-704` applies a standing hit `-min(6, pickupMisses×3)` when `pickupMisses > 0`.

**Assessment:** Delays are real state changes (due date +3, payment cut, standing hit) and settle through the ledger. No cosmetic no-op found.

**Finding (LOW):** the `PROCESSOR_PICKUP_MISSED` notice/enabling hint appears only *after* the Night roll; the agent cannot pre-emptively reschedule (no tool to move a pickup before the missed-night draw). **Fix:** add a `reschedule_processing` action that moves `dueDay` before the risk window for a fee.
