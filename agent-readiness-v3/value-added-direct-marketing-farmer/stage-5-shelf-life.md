# Stage 5 — Shelf life

## Intended behavior

Finished goods have a dated shelf life; after expiry the lot takes one haircut and is refused at sale. The design: `PROCESSING_LINES[*].shelfLifeDays` plus `SHELF_LIFE_SPOILAGE_SHARE` and `advanceProcessingNight` ([lat.md/crop-operations#Value-added processing](../../lat.md/crop-operations.md#value-added-processing)). The four-phase/365-day clock must give a conforming batch enough days to sell before decay.

## What works now

- Profiles publish shelf lives: cheese 60, butter 45, canning 365, freezing 180, curing 90 days (`src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES:26-123`). All fit inside a single 365-day horizon; canning is exactly a full year, so a day-1 canning batch can still be sold on day 365 if disciplined.
- `advanceProcessingNight` (`src/farmbench/engine/value-added-processing.ts#advanceProcessingNight:492-532`) computes expiry as `producedYearIndex*365 + producedDay + shelfLifeDays`, applies `valueCents * (1 - SHELF_LIFE_SPOILAGE_SHARE)` once (60% haircut, `:196`), and marks the batch `spoiled`.
- **v2 F-03 stays fixed:** `runNightDomainPasses` calls `advanceProcessingNight` at `src/farmbench/engine/labor-system.ts:545`, and that helper is invoked from both the owner-only night path (`:595`) and the hired-labour path (`:927`). No hired crew is required for decay on a seed-1 farm.
- Sale gating is implemented in both paths: `sellFinishedGoodLot` returns `EXPIRED_PRODUCT` for a spoiled batch (`src/farmbench/tools/registry/markets.ts:124-127`), and `sell_direct` does the same (`src/farmbench/tools/registry/market-channels.ts:322-337`).
- Observation surfaces spoilage: `value_added:spoilage` alert naming `get_value_added_status` (`src/farmbench/engine/observe.ts:1892-1906`) and `batchesInFlight`/spoiled counts (`:1908-1916`). This closes v2 F-07 for shelf life.

## What is broken or missing now

- Shelf-life logic cannot be exercised through the dispatcher until F-13 is fixed: a finished lot with fractional kg crashes at the first phase close, which happens **before** it can age to expiry. v2's spoilage probe (day-1 batch with 1-day shelf life → 60% haircut after three `end_day`s → `EXPIRED_PRODUCT`) was possible on the then-current code but the current invariant gate would reject that batch's fractional quantity first.
- The haircut applies only to `valueCents`, not to `quantity`; a spoiled lot remains nominally full-volume and can still be selected by `sellFinishedGoodLot`'s lot search before the spoilage check (`markets.ts:118-127`). The check is correct today, but the data model makes "spoiled but full quantity" the normal state, which is easy for a future caller to misuse.
- Storage conditions (bin prep, moisture, aeration) affect raw grain spoilage ([lat.md/crop-operations#Hauling and storage](../../lat.md/crop-operations.md#hauling-and-storage)) but do not slow finished-good shelf-life decay; there is no cold-chain modifier tying a cooler line to longer shelf life.

## Exact fixes

1. Land F-13 (stage 4) first; then re-run the spoilage probe through `invokeTool` to confirm the alert, haircut, and `EXPIRED_PRODUCT` gate still work with integer quantities.
2. Consider storing `spoiledQuantity` or zeroing the saleable quantity on expiry in `advanceProcessingNight` (`value-added-processing.ts:507-518`) so a spoiled lot cannot be mistaken for sellable by any future settlement path.
3. If cold-chain realism is wanted, add a `shelfLifeMultiplier` to cooling-line profiles in `POSTHARVEST_LINES` and pass it into `ProcessingBatchState.shelfLifeDays` when the raw lot was cooled; otherwise document that shelf life is line-fixed.
