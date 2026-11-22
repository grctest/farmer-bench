# Stage 6 — Settlement

**Question:** Do outlet sales post real cash, net of fees, with the ledger balanced and receivables actually collected?

## Intended behavior (lat.md)

`lat.md/finance.md#Finance and capital#Ledger` says every money movement is a balanced posting and `assertLedgerBalanced` guards every state check. `lat.md/finance.md#Finance and capital#Night settlement` and `lat.md/finance-night.md#Night finance internals` describe the fixed Night subsystem order. `lat.md/marketing-channels.md#Marketing channels#Direct channels` and `lat.md/enterprise-economics.md#Enterprise economics#Chains and sale paths` say sale paths pay settled lot value to cash. `lat.md/livestock-systems.md#Movement, processing, and reportables` describes processor delivery closing the animal lifecycle.

## What works now

- **Auction settles immediately to cash.** `manage_livestock action=auction` posts `cash` debit / `livestock_sales` credit for `result.netCents` and refreshes `finance.cashCents` from `accountBalanceCents` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:363-385`). Verified net 1,584c posted for the 5-head layer auction.
- **Processor sales book a receivable and collect it.** `send_to_processing` debits `receivables` / credits `livestock_sales` and schedules a `kind:'processing'` item due 14 days later (`src/farmbench/tools/registry/markets.ts:1565-1594`); `settleDueProcessing` in `src/farmbench/engine/market-system.ts:601-621` (called from the market tick at `:185`) later credits `cash` / debits `receivables`. Verified: two day-1 receivables (776c + 748,462c = 749,238c) were collected on day 16 — cash rose from 5,777,142c (day 15) to 6,514,033c (day 16), i.e. +736,891c after one day of ~12,347c operating burn.
- **Product sales settle catalog value with quality and welfare.** `sell_product` computes catalog `base_price × quantity × certification × welfare × quality` and posts cash, rejecting caller prices (`src/farmbench/tools/livestock/registry-livestock-sales.ts:548-607,97-165`). Verified: 5 spent hens sold for 773c revenue on 750c book value (welfare 1.03, friction 2c).
- **Pickup misses are real settlement risk.** At the due day, `livestock.ts:520-559` calls `processorPickupOutcome` (`src/farmbench/engine/livestock-health.ts:271-316`); a seeded miss reschedules the item +3 days and cuts the payment 10-15% with a `PROCESSOR_PICKUP_MISSED` notice, so processor cash is not guaranteed.
- **Ledger invariants hold across the probes.** Every observed `end_phase`/`end_day` through day 23 returned `OK` with the day advancing exactly four ticks and a balanced ledger; no postings threw.

## What is broken or missing now

- **Fees are not honored on the auction path (PA-2).** Settlement correctly posts whatever `auctionSale` returns, but because the caller can zero `commissionBps`, `shrinkPct` and `yardageCentsPerHead`, the "net of fees" cash is attacker-chosen; the posted `feeSchedule` data does not match the amounts actually deducted (stage 3). This is the single biggest settlement-integrity problem.
- **Cash from a same-day buy-and-process loop can exceed the purchase cost (PA-3 adjacent).** Buying 30 feedlot head for 3,600,000c and immediately sending 5 to processing yielded 748,462c (≈149,692c/head) versus 120,000c/head paid, before daily operating costs. Combined with the missing standstill, the receivable path partially funds itself; a profit claim from this loop would be an artifact of gate divergence, not outlet discipline.
- **Receivable timing is opaque in orientation.** The agent sees the booked `scheduledId` and payout but `buildObservation` surfaces only a generic 14-day `cashFlow` view; there is no outlet-specific "receivable due day" field tied to the sale, so cash-planning around the 14-day lag requires reading the raw scheduled item (PA-6).
- **Residue fines are posted before the quarantine gate on the product path (stage 4)**, so a sale that cannot legally occur can still debit `fines`/`cash` — the only money movement in this loop that is not a sale settlement.

## Exact fixes

- PA-2 — Once auction fees are engine-owned (stage 3 fix), settlement will post a fee-adjusted net automatically; add a settlement test asserting `cash` delta equals `gross - commission - shrink - yardage` computed from the engine schedule, not from arguments.
- PA-3 — Apply the arrival standstill to `send_to_processing` so the immediate buy→process arbitrage is blocked on the same terms as the other outlets.
- Add `outlets.receivables` to `Observation` (`src/farmbench/engine/observe.ts#buildObservation:643`) listing outstanding `kind:'processing'` items with `dueDay` and `amountCents`, and cite `lat.md/finance.md#Finance and capital#Ledger`.
- Reorder the residue/quarantine checks in `sellLivestockProduct` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:267-372`) so no fine is posted for a blocked sale.
