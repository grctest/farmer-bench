# Stage 7 - Catalog and tool wiring

Is there a flower-cull product and a compost feedstock record, and are disposal tools exposed?

## Gate verdict

**Partially functional.** A cull channel is cataloged but unreachable; compost feedstock has no
flower record.

## Evidence matrix

| Trace item | Finding | Source symbol | Evidence |
|---|---|---|---|
| Cull channel | `flower_cull` for cut_flowers/sunflower_flowers | `src/farmbench/catalog/data/markets/markets.json:117-132` | source-verified |
| Cull grade | in `GRADE_DISCOUNTS` | `src/farmbench/engine/grade-discounts.ts:64` | source-verified |
| Sale tool | `sell_direct` | `src/farmbench/tools/registry/market-channels.ts:409-418` | source-verified |
| Disposal tool | `disposeFlowerLot` | `src/farmbench/engine/flower-enterprise.ts:470` | source-verified |
| Disposal cost | 25 cents/bunch | `flower-enterprise.ts:38` | source-verified |
| Compost feedstock | herd manure only | `src/farmbench/engine/manure-storage.ts:873-899` | source-verified |

## What works

- A cull lot has a costed disposal and a cataloged cull buyer.

## What is broken

- The cull buyer cannot accept cull (F60-01); compost has no flower feedstock (F60-03).

## Fix

Wire the cull channel or remove it, and add the flower feedstock record if composting is intended.
