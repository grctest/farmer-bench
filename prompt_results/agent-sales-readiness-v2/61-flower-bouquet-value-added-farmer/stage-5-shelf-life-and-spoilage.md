# Stage 5 — Shelf life and spoilage

## Objective

Does `SHELF_LIFE_SPOILAGE_SHARE` and the graded-lot gate actually block an
expired bouquet/wreath before cash is posted?

## Evidence

**Evidence class:** `source-verified` + `runtime-probed`.

Probe commands (seed 1):

```sh
bun prompt_results/agent-sales-readiness-v2/61-flower-bouquet-value-added-farmer/probes/flower-probe.ts
bun prompt_results/agent-sales-readiness-v2/61-flower-bouquet-value-added-farmer/probes/flower-probe2.ts
```

Additional real-clock probe (12 `advance_one_day` calls, seed 1): a bouquet
produced morning day 1 with `shelfLifeDays: 10`:

- At day 13 morning the batch was stamped `spoiled: true` by the Night driver
  (`advanceProcessingNight`, called from `labor-system.ts` line 565), and the
  lot book value was written down by `SHELF_LIFE_SPOILAGE_SHARE = 0.6`
  (remaining 81,532 c from ~203,830 c). Ledger posting is cash-neutral
  (debit `losses`, credit `inventory`).
- `sell_product` after expiry returned `code: "EXPIRED_PRODUCT"` with no cash
  delta and no inventory movement (standing unchanged at 51).
- Without the Night write-down, at day 12 (past the 10-day shelf life) the sale
  gate still returns `EXPIRED_PRODUCT` from clock arithmetic in
  `finishedGoodSaleGate` — verified by `flower-probe2.ts`
  (`batchSpoiled: false`, `sellCode: "EXPIRED_PRODUCT"`).
- `dispose_expired_finished_good` before the Night write-down returns
  `PRECONDITION_FAILED`; after the Night write-down it returns `OK` and posts
  `writtenOffCents: 81532` plus the 2,500 c disposal cost. This matches the
  documented "dispose after spoilage" flow, but it is a dead end for an agent
  that notices expired stock before Night.

Readout gap: `get_food_safety_status` returns `saleBlock: null` for the expired
finished bouquet because it calls `finishedGoodSaleBlock` (withdrawal +
traceability only) instead of the live `finishedGoodSaleGate` (expiry + source
herd withdrawal). Recorded as F-03.

Source symbols inspected:

- `src/farmbench/engine/value-added-processing.ts#SHELF_LIFE_SPOILAGE_SHARE` (line 299)
- `src/farmbench/engine/value-added-processing.ts#advanceProcessingNight` (line 1299)
- `src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate` (line 667)
- `src/farmbench/engine/value-added-processing.ts#effectiveShelfLifeDays`
- `src/farmbench/engine/labor-system.ts` Night caller (line 565)
- `src/farmbench/tools/registry/w3-read-tools.ts#get_food_safety_status` (line 404)
- `src/farmbench/tools/registry/value-added-processing.ts#dispose_expired_finished_good` (line 326)

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Runtime probe: seed 1, plus 12 real day ticks
- Outcome: **works** — spoilage write-down and the `EXPIRED_PRODUCT` sale block
  are live and prevent cash from being minted; the readout does not disclose
  the expiry.

