# 08 · Settlement and evidence — does announced value land, or is it cosmetic?

**Verdict: PASS (non-cosmetic) in session runs; econ PARTIAL** `[source-verified]` + `[committed-artifact]`

## Evidence the step is real and lands

1. **State:** `advanceMarketRhythmNight` writes `pricesCents` + `appliedReports`
   + `MARKET_REPORT` notice (`engine/market-rhythm.ts:103-133`); invariant
   `assertMarketRhythmState` bounds/dedupes the history
   (`engine/state/invariants-extra.ts:1112-1121`).
2. **Quote:** every read path (`get_market_prices`, `get_spot_quote`,
   sales-slice `spotQuoteForLot`, `cashBidCents`) reads the same persisted
   `pricesCents` — the step is observable before selling (audit 01 stage 01).
3. **Cash/receivables:** next-evening sales settle through `sellSpotLot`
   (cash or receivables debit, `crop_sales` credit — `engine/markets.ts:895-933`);
   deferred forwards collect via `settleDueCollections`
   (`engine/marketing-contracts.ts:970`).
4. **NAV:** proceeds enter the single NAV fold as cash/receivables; unsold lots
   stay at book (no mark-up), so the announcement is NAV-invisible until sold.
5. **Buyer standing:** `recordBuyerSale` after outlet settlement
   (`engine/buyer-standing.ts:158-164`) moves future price multipliers.

## Committed-artifact anchor

No committed baseline scenario exercises a report day (mechanic scenarios are
`pulse_grain_sale`, `limit_order_fill`, futures, grade, specialty, etc. —
`docs/reference/scripted-year-baseline.json:47-405`) `[committed-artifact]`.
The announcement path is therefore **[source-verified] only** this run; a
report-day mechanic scenario is proposed in F-06's regression.

## Cosmetic? No — but narrow

The effect is live, observable and settleable for exactly one evening per
report (stage 05), symmetric in sign, ≤1.8% in size, and upside-capped at spot
by lot book value (F-01). In raw engine runs it is absent entirely (F-02).
