# Stage: Harvest and grade

Verdict: **Fully functional in source; not reachable in a 365-day run**

Harvest mints a graded, value-bearing fruit lot once per year, but only after bearing.

| Claim | Source symbol | Gate | Evidence |
|---|---|---|---|
| age gate and no double harvest | `#harvestBlock` (863-886) | Executed | source-verified |
| lot id `FRUIT-<fieldId>-<year>` and duplicate guard | 883-886 | Executed | source-verified |
| grade thresholds 0.85/0.7 with factors 1/0.85/0.65 | 900-907 | Effective | source-verified |
| quantity = acres*yield*factor*trainingYield | 891-899 | Effective | source-verified |
| yield history recorded and bounded | 911-936; `#recordBlockYield` (560-600) | Settled | source-verified |
| instantaneous-sale basis stamped | 947-963; `#FRUIT_INSTANT_SALE_BASIS` (280-284) | Effective | source-verified |

Trace: handler is `harvest_perennial_block` (order 150.5, M/A/E); schema is generated (no hand-written inputSchema) from common arg keys, which include fieldId/field_id. The engine reads the persisted block, refuses juveniles, refuses a same-year second harvest (`ALREADY_HARVESTED`) and a duplicate lot id (`DUPLICATE_LOT`, mapped by the tool to `PRECONDITION_FAILED`), computes the quality factor, and appends one lot to inventory. No cash moves at harvest. `qualityFactor` is applied twice: once to physical quantity (891-899) and again through `gradeFactor` on price (906-910); this is at least a modelling ambiguity (finding L-07). For grape the stage is unreachable inside one 365-day run because of the 3-year bearing gate, so its runtime behaviour is not re-probed.
