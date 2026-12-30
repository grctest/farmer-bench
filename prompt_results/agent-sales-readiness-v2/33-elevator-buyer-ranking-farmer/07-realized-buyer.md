# 07 — Realized buyer: does the grain go to the top-ranked buyer and cash match the quote?

## Verdict

**Grain goes to the top-ranked buyer; cash does not match the quoted net revenue.** The receipt lot carries `buyerId: direct_csa` and `settle_elevator` routes and reports that buyer, but the payable price is capped at the lot's pre-sale book value inside `settledLotPriceCents`. The top-ranked buyer's premium is therefore reported (`realizedPriceCentsPerBu: 531`, `premiumCentsPerBu: 96`) but not paid: the cash is 500c/bu.

- Evidence class: `runtime-probed` (`run/probe-settle.out.json`); `source-verified` for the price authority.

## End-to-end probe (`probe-settle.out.json`)

Setup: `seed: '1'`, day 200 evening, 500 bu corn (US No. 1, 14% moisture, `valueCents: 250000` → 500c/bu book).

| Step | Result |
|---|---|
| `get_elevator_matrix` | `dest: direct_csa`, `rankedBuyerId: direct_csa`, top offer `netRevenueCents: 278280`, `premiumCentsPerBu: 101`, `transportCostCents: 2220` |
| `schedule_delivery` (day 201 afternoon) | `OK`, booking `DELIVERY-1` |
| `haul_load` | `OK`, `dest: direct_csa`, `WO-001`, freight 2,220c, `queueWaitHours: 0` |
| ticks to receipt | 4 ticks; `L-WO-001-ELEV`, 499 bu, `storageStructureId: elevator`, **`buyerId: direct_csa`** |
| `settle_elevator` (no `dest`) | `OK`, `dest: direct_csa`, `buyerId: direct_csa`, `basisCentsPerBu: 0`, `premiumCentsPerBu: 96`, `realizedPriceCentsPerBu: 531`, `rankedNetRevenueCents: 262749` |
| actual cash | `settlementCents: 249500`, `netRevenueCents: 249500`, `priceCentsPerUnit: 500`, `cashDeltaCents: 249500` |

Print of the money mismatch:

- Ranked at day 200: 278,280c; at settle: `rankedNetRevenueCents` 262,749c (499 × 531c gross after grade).
- Paid: 249,500c = 499 bu × **500c** (the lot's `valueCents`/book), with a ticket `grade_discount: -13248` on top.
- `realizedPriceCentsPerBu` (531) is 31c/bu above the 500c actually paid; the ranked premium (96c) never lands.

## Why: the book-value clamp

`settle_elevator` passes `lot.valueCents` into `settledLotPriceCents` (`src/farmbench/tools/registry/logistics.ts`, around the `settledPricing` call). In `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (line 882):

```ts
const payable = bookValueIsCostBasisOnly
  ? gradeAdjustedMarketPriceCents
  : stateFactor > 1
    ? Math.round(basePrice * stateFactor)
    : Math.min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents);
```

A harvest lot's `valueCents` is stamped at harvest from the harvest-day quote (`src/farmbench/engine/harvest.ts:926`). So a later buyer quote that is *higher* (including any premium/basis) is clipped to the harvest book value; the buyer premium can only matter if the market has fallen below book.

Isolated proof: the same probe settles a second elevator lot with `valueCents: 100000` (200c/bu book) to the same `direct_csa` destination:

```json
"settleLowBook": {
  "code": "OK",
  "data": {
    "dest": "direct_csa",
    "premiumCentsPerBu": 96,
    "realizedPriceCentsPerBu": 531,
    "priceCentsPerUnit": 200,
    "settlementCents": 99800
  },
  "cashDeltaCents": 99800
}
```

The buyer quote says 531; the cash pays 200.

## What does work

- The chosen buyer is persisted through `haul_load` (`crop-haul.ts:672` sets `buyerId: effectData.dest`) and used by `settle_elevator` when no `dest` is given.
- `destinationRealizedPriceCents` (`elevator.ts:1232`) resolves the buyer's premium/basis from the ranked offers (with a fallback to `offers[0]` when the named `dest` is not in the ranked set).
- `buyerReputationScore` moves after a sale (50 → 52 in the probe), so `recordBuyerSale` is live.

## Fix

- In `settle_elevator`, treat the ranked buyer quote as the price authority: either pass `bookValueIsCostBasisOnly: true` into `settledLotPriceCents` (as processed goods already do), or stop passing `valueCents` when a ranked destination quote is being applied so `gradeAdjustedMarketPriceCents` (which includes basis + premium) sets the payable.
- Add a regression test: a lot with `valueCents` below the ranked realized quote must settle at the realized quote (not the book value), and `settlementCents` must equal `rankedNetRevenueCents` minus freight already paid and queue idle.
- If the book clamp is intentional (book = cost basis, margin only realized on sale), then `realizedPriceCentsPerBu` and `rankedNetRevenueCents` must be computed with the same clamp so the ticket stops advertising a price that will not be paid.
