# Stage 7 - Catalog and tool wiring

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `src/farmbench/catalog/data/crops/sunflower.json`, `src/farmbench/catalog/data/grain-handling.json`, `src/farmbench/catalog/data/markets/markets.json` (sunflower rows), `src/farmbench/engine/calibrated-finance.ts#RMA_CROP_PROFILES`, `src/farmbench/catalog/schemas.ts#CROP_IDS`.

## What works

- The `sunflower` crop record is loaded (id in `CROP_IDS`), the oilseed handling profile supplies the 28-32 lb/bu test weight, and the RMA crop profile documents the bushel basis used to express ¢/lb as ¢/bu.
- Market channels list `sunflower` in the elevator, coop, direct, CSA, food-hub and oil-crush channels with `lb` units where declared, while `sunflower_flowers` is served only by `florist_direct` and `flower_cull`. Catalog assembly validates channel crop ids.
- `sell_direct`, `sell_spot`, `settle_elevator` and `sell_product` are all registered.

## What is broken

No wiring defect: both the oilseed and ornamental products exist and are routed to compatible channels.

## Fix

None.
