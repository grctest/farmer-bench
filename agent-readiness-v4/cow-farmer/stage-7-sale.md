# Stage 7 — Sale (v4)

## Intended behavior

`prompts/02-cow-farmer.md` §3.7 requires `sell_product` aliases `milk`, `beef-calf`, `cull-cow`, `graded-carcass`, `send_to_processing`, processor capacity, auction fees/commission, reserve, movement certificates and standstill.

## Current state

**Works.** All five cattle aliases settle through `process_livestock` (`src/farmbench/tools/registry/animal-care.ts`, F4 fixed) and catalog-priced lots (`src/farmbench/tools/livestock/registry-livestock-sales.ts`). `send_to_processing` (`src/farmbench/tools/registry/markets.ts`) enforces quarantine, withdrawal, per-head sale gates, welfare/transport, and a persisted daily capacity counter `processorDeliveryUsage` (`:979`, `:1168-1169`; F7/F19 fixed half). F20 fixed half: residue fines post to the ledger.

**Broken/missing — F7/F19 (High/Medium, still-open).** `markets.ts` still contains no `auctionFeeSchedule`/commission/yardage, no `arrivalStandstill`, no `issueMovementCertificate`, and no `appendHerdMovement` call on the primary path; those live only in `src/farmbench/tools/livestock/registry-livestock-depth.ts`. `manageProcessorQueue` does not read `processorDeliveryUsage`. `sellLivestockProduct` also skips certificate/standstill checks. F20 residual: `src/farmbench/engine/food-safety.ts#PRODUCT_RESIDUE_SPECIES` maps `cull-cow -> ['dairy_cow','beef_cow_calf']` while `speciesForLivestockProduct` returns only `'beef_cow_calf'`. N5 now FIXED with residual: `species` is in `COMMON_TOOL_ARG_KEYS:327`; `herdId` is also exposed, while the `lot_id -> inventoryLotId` alias remains.

## Fix

Delegate `send_to_processing` to the depth `processor_delivery` path (or call fee/standstill/movement helpers directly), make `manageProcessorQueue` report used capacity, add certificate/standstill checks to both primary sale tools, and align the two residue species maps.

## Verdict

Money settles correctly; the compliance/fee perimeter of processing remains bypassable.
