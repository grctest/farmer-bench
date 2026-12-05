# 44 §3.7 Profit — reconciliation and the missing counterfactual

Stage verdict: **Not verifiable economically** (source-verified plumbing; no persona-profit evidence). Overall persona verdict remains Partially functional on technical support.

## Reconciliation chain (source-verified)

Money in: `sellSpotLot` revenue (effectivePrice × paidQuantity − drying) → friction posting (marketing/cash) → queue idle cost → `recordBuyerSale` standing; elevator path: ticket lines (freight, handling, drying, dockage) balanced; forwards: receivable at settlement → `settleDueCollections` cash (buyer-default haircut/recovery). Money out for information: sensor purchase, subscription prepay, advice visit cost — all balanced postings through the info-economy pay paths (§2). NAV (`scoreFarmRun`, scoring.ts:1033) reads cash + inventory-at-lot-value + receivables − payables from the same ledger (`postLedgerEntry`, ledger.ts:147); forecast/plan records contribute **zero** to NAV (no bucket, no posting consumer found by grep).

So a reconciliation is *mechanically* possible: Δcash = sale net revenues − freight/queue/friction − information spend − repair/operating costs; ΔNAV additionally reflects remaining inventory marks. Nothing in the forecast/plan seam enters either side — the persona's edge must come entirely from *timing choices* (when to sell, which lot, advice signalRef or not), not from forecast accuracy per se.

## The missing lane (F44-2, High, historical PFM-08 still open)

`docs` lenses: the committed `price-forecast-farmer` counterfactual (`lifecycle-drivers-environmental.ts:1156-1159`) is built by `marketLens` (:717-743), which merely transforms opening state to a fixed corn price (530 vs 315) plus a stocked lot, then runs generic SALE_STEPS. It does **not**: submit forecasts, vary forecast accuracy, buy advice/sensors/subscriptions, enable market rhythm, or sell on a report day. The sibling `advice-rumour-price-signal-farmer` lens (:1160-1166) is likewise a price transform. Grep for accurate/inaccurate forecast arms found none. Therefore:

- There is **no committed or source-visible fixed-seed evidence** that accurate forecasting → better sale price → profit, for any seed.
- The only accuracy→cash seam is `adviceSalePriceMultiplier` capped at `ADVICE_SALE_PRICE_CAP_BPS = 100` (1%) on corn price signals (§2/§6) — bounded, corn-only, and independent of `submit_forecast` calibration.
- Report-day timing (§5) is real for one day but erased at the next close and excluded from forecast replay.

## Controls that would be needed (proposed, not run)

Accurate-forecast arm (submit price forecast = replayed/live close ±ε, sell spot Evening of report day+1 with/without signalRef) vs inaccurate arm (forecast off by ±20%, same sale day) vs no-information control (no sensor/subscription/advice spend, same sale day), same seed/opening/lot, comparing net cash after friction/queue/freight and info spend. Until such a lane exists (or is probed under operator authorization), economic viability is **not established** — separately from technical support, which is Partial.

Note on generic profitability: root `README.md` states published scripted seeds 1–3 are unprofitable with flags checked against recomputed profit; per prompt §2 neither that nor any single seed establishes this persona's viability. Committed-artifact class; not used as current-source proof.
