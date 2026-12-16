# Stage 5 — Spoilage

Question: does `EXPIRED_PRODUCT` reject an out-of-date lot before any cash is posted?

## What works

- **source-verified** `finishedGoodSaleGate` returns `EXPIRED_PRODUCT` when the batch is marked spoiled or when `producedYear*365 + producedDay + shelfLifeDays <= now` (`src/farmbench/engine/value-added-processing.ts:630-645`).
- **source-verified** `sellFinishedGoodLot` calls the gate before `sellSpotLot` and maps the block to the `EXPIRED_PRODUCT` code (`src/farmbench/tools/registry/markets.ts:228-240`), so no cash or inventory moves on refusal.
- **source-verified** The same gate blocks neighbour/donation outlets (`community.ts:420-440`) and the graded-lot processing outlet (`value-added-processing.ts:900-910`).
- **source-verified** `EXPIRED_PRODUCT` is a published tool code (`tools/tool-codes.ts:224`).

## What is missing for an agent

- **source-verified** The expiry check runs on the *selected* lot (first match), not on all lots, so an expired first lot hides a valid second one (stage 4).
- **source-verified** There is no disposal path for an expired finished good in this tool: the agent must find another outlet that accepts refused lots, and the refusal does not name one.

Fix: name the disposal outlet in the `EXPIRED_PRODUCT` result and select the lot by freshness.
