# Stage 6 - Animal mutation

Question: does the sale remove the correct animals from the correct species cohort?

## What works

- The head removal for young stock happens once, at processing, not at the product sale: `send_to_processing` calls `removeHead(state, herdId, headCount, scope.animalIds, isWeanedSaleProduct ? weanedHeadProcessed : undefined)` (`src/farmbench/tools/registry/animal-care.ts:1402-1408`), and `removeHeadAndValue` in `src/farmbench/engine/livestock-value.ts` decrements `head` and `weanedHead` together and returns removed book value (`livestock-value.ts:201-271`).
- The created lot carries `processedLotProvenance(herd.id, headCount)` (`headAlreadyRemoved`) and `origin.herdId` (`animal-care.ts:1415-1460`), so the sale cannot remove the same head twice: `headAlreadyRemovedFromLot` (`livestock-value.ts:390-402`) suppresses live head removal (`registry-livestock-sales.ts:1350-1391`).
- A movement record is appended with the removed animal ids (`recordHerdMovementInState`, `animal-care.ts:1409-1415`).
- Direct live sale of the matching cull product still removes head from the herd at sale time (`removeHeadAndValue`, `registry-livestock-sales.ts:1470-1490`).

## What is broken or missing

- No double-removal defect found. The design is a two-step mutation (process then sell); an agent that expects the sale itself to select animals can be misled by the ignored `head` argument (FB-46-03).
- The sale's herd lookup for pickup (`state.livestock.findIndex(herd.speciesId === productSpecies && herd.head >= headRemoved)`) is species-based, not lot-origin-based (`registry-livestock-sales.ts:1391-1408`). For a dairy-origin beef-calf lot this can bind the pickup to a different beef herd (part of FB-46-01).

## Fix

Prefer the lot's persisted `origin.herdId` when resolving the herd for pickup, and include every species that can produce the product (FB-46-01 fix).
