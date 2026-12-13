# Stage 8 - Settlement and evidence

Question: does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## Evidence chain

- Cash: product sale revenue is `settledUnitCents * quantity / unitsPerPriceUnit * settlementStageMultiplier`, where the stage includes `welfareMultiplier` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:1226-1250`). The ledger books the revenue in the same call.
- Receivable: processor deliveries schedule a `processing` item with `amountCents = settledPayoutCents` (`src/farmbench/tools/registry/markets.ts:1845-1865`), and the payout already includes the welfare/transport multiplier (`:1798-1805`). A later settlement collects it.
- NAV: removing head through `removeHeadAndValue` and booking the payout nets against removed book value (`markets.ts:1870-1890`; `livestock-value.ts#livestockSaleBookValueEntries`), so a welfare haircut or premium changes the sale gain/loss and thus NAV.
- Buyer standing: processor standing is priced separately (`processorStanding.priceMultiplier` at `markets.ts:1802-1804, 1940-1960`); low welfare at delivery records a compliance violation through `recordWelfareViolation` (`livestock-welfare.ts:296-302`, called from `registry-livestock-depth.ts` on a transport violation). Product sales do not move buyer standing.
- Evidence: sale responses report `welfareScore`/`welfareMultiplier` (`registry-livestock-sales.ts:1637`), processor responses report `welfareScore`, `welfareMultiplier`, `publishedWelfareMultiplier`, `deliveryAcceptance` (`markets.ts:1966-1979`), and observation reports the herd welfare block (`observe-alerts.ts:3648-3654`).

## What works

The welfare band changes cash and receivables, and the processor path can reject the load. The mechanic is not cosmetic, and the multiplier is applied exactly once in each outlet.

## What is broken or missing

- No fixed-seed probe was executed in this batch, so no dollar figures are claimed. Source-level, the effect size is bounded by the 8% curve (7.5% achievable).
- There is no welfare line in a P&L or NAV report: the premium is inside product revenue and the processor payout, so a year-end attribution needs the per-sale response fields.
- A below-floor herd's welfare violation is recorded only on a transport violation, not on every processor rejection (`registry-livestock-depth.ts` rejection paths return state unchanged for a plain below-floor refusal).

## Agent impact

The agent can verify the band on each ticket but cannot reconcile the season's welfare effect without storing responses, and a below-floor delivery may leave no violation record.

## Fix

- Add a `welfarePremiumCents` field (the delta between base and welfare-adjusted revenue) to each sale response and a per-herd accumulator for the year-end read.
- Record a welfare violation on every below-floor delivery rejection, not only on transport violations.

