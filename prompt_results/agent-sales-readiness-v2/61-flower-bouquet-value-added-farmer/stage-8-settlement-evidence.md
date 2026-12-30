# Stage 8 — Settlement and evidence

## Objective

Does a fixed-seed year show the value actually landing in cash, receivables, NAV
or buyer standing, or is the mechanic cosmetic?

## Evidence

**Evidence class:** `source-verified` + `runtime-probed`.

Fixed-seed dispatcher probe (`--seed 1`, repeated with `--seed 2`; both seeds
produced identical results):

```sh
SEED=1 bun prompt_results/agent-sales-readiness-v2/61-flower-bouquet-value-added-farmer/probes/flower-probe.ts
SEED=2 bun prompt_results/agent-sales-readiness-v2/61-flower-bouquet-value-added-farmer/probes/flower-probe.ts
```

Honest run (build bouquet line → process 200 `florist_a` bunches → sell
66.768 kg through `sell_product`):

| Metric | Before | After | Delta |
|---|---|---|---|
| Cash | 10,000,000 | 8,403,497 | −1,596,503 |
| NAV | 22,267,700 | 22,341,197 | +73,497 |
| Inventory value | 130,000 + opening | 0 | −130,000 |
| Elevator standing | 50 | 52 | +2 |

Breakdown: −1,800,000 c line capital − 76,929 c processing cost + 280,426 c
finished-good cash = −1,596,503 c cash; the +73,497 c NAV gain is the realised
margin (sale revenue less the consumed raw value and transformation cost).

Expired run (same lot held past the 10-day shelf life, Night write-down applied):
`cashDelta` −1,876,929, `navDelta` −124,157, standing 50 → 50, and
`sell_product` returned `EXPIRED_PRODUCT` with no cash posted.

Real-clock confirmation (12 `advance_one_day` ticks, seed 1): day 13 morning
showed the batch `spoiled: true`, the finished lot written down to 81,532 c,
`sell_product` → `EXPIRED_PRODUCT`, `dispose_expired_finished_good` → `OK`
(writtenOff 81,532 c + 2,500 c disposal). Over those 12 days the ledger moved by
`cashDelta` −161,580, `navDelta` −206,324, `inventoryDelta` −125,610. The same
probe under `SEED=2` produced identical flower-lot outcomes (spoiled, 81,532 c,
`EXPIRED_PRODUCT`, food-safety `saleBlock: null`, disposal `OK`); only the
farm-wide NAV curve differs because market prices are seed-driven.

`settledLotPriceCents` (market-sale-paths.ts line 645) is the one settlement
authority; the finished-good branch treats book value as cost only and pays the
register quote. Cash is posted by `sellSpotLot`/`postLedgerEntry` to `cash` and
`crop_sales`; buyer standing moves through `recordBuyerSale` →
`recordSaleReputation` (+1 for < 50,000 c, +2 for ≥ 50,000 c).

Not probed: a full 365-day farm-year loop (per the operational instruction to
cap probes at a small number of ticks). The night cadence and settlement path
were verified over 12 real days; no gap in the sale/settlement clock was
observed.

Source symbols inspected:

- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (line 645)
- `src/farmbench/engine/markets.ts#sellSpotLot` (line 951)
- `src/farmbench/engine/buyer-standing.ts#recordBuyerSale` (line 229)
- `src/farmbench/engine/reputation.ts#recordSaleReputation` (line 252)
- `src/farmbench/engine/scoring.ts#computeNav`
- `src/farmbench/tools/registry/markets.ts#sellFinishedGoodLot` (line 170)

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Runtime probe: seed 1 and seed 2 (identical); 12-day real clock
- Outcome: **works** — finished-flower money lands in cash and moves NAV and
  buyer standing as expected.

