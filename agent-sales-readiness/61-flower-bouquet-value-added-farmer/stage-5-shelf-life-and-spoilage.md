# Stage 5 — Shelf life and spoilage

`SHELF_LIFE_SPOILAGE_SHARE` and the graded-lot gate must block an expired bouquet/wreath before cash is posted. The mechanism is real; no flower lot can carry a shelf life today.

## What works

- `SHELF_LIFE_SPOILAGE_SHARE = 0.6` (`value-added-processing.ts:208`). `advanceProcessingNight` (`:732-804`) computes expiry as `now >= produced + shelfLifeDays` (`:739-744`), writes the lot's `valueCents` down to 40% (`:750-757,781-789`) and posts a balanced `losses`/`inventory` ledger (`:758-777`), marking the batch `spoiled: true` so the same night is not charged twice (`:796-800`).
- `sellFinishedGoodLot` rejects an expired lot with `EXPIRED_PRODUCT` (`markets.ts:143-146`); `sell_direct` does the same (`market-channels.ts:517-531`).
- `gradedLotSaleGate` (`value-added-processing.ts:257-283`) returns `EXPIRED_PRODUCT` when `gradedSpoiled === true` (`:263-265`) and `WITHDRAWAL_ACTIVE` when a matching herd withdrawal is active (`:272-281`); it is invoked at `market-channels.ts:481-496`.
- `finishedGoodSaleGate` (`:342-376`) blocks a finished lot whose lineage or inherited withdrawal is not clean; both gates read only persisted state, so a caller cannot clear a hold through sale args.

## What is broken or missing for an AI agent

- No flower batch can exist, so no `shelfLifeDays` can be stamped (`value-added-processing.ts:637` reads a line profile that has no flower row). There is no dated bouquet/wreath lot to expire.
- `advanceProcessingNight` runs only when `state.extendedSystems?.valueAdded?.batches` exists (`:736-737`); without a flower line the agent's cull/stem inventory is outside the spoilage clock entirely.
- The 60% haircut is a code constant (`:208`) with no catalog provenance, and it applies to every processed grade uniformly — a short-life bouquet would inherit the same share as a 365-day canned lot.
- `finishedGoodSaleBlock` (`food-safety.ts`) checks withdrawal and traceability but has no flower-specific shelf-life rule; a future flower line must add its own dated batch record or the gate will not fire.

## How to fix

1. Add bouquet/wreath lines with their own `shelfLifeDays` (`value-added-processing.ts:38-135`) so batches carry an expiring date at `:637`.
2. Move `SHELF_LIFE_SPOILAGE_SHARE` (`:208`) into a catalog-published band with per-line overrides, registered in `catalog/provisional.ts#PROVISIONAL_REGISTER`.
3. Verify the `EXPIRED_PRODUCT` branch with a seed-1 probe once a flower batch can be produced.

## Evidence

- `src/farmbench/engine/value-added-processing.ts:208,257-283,342-376,503-640,732-804`; `tools/registry/markets.ts:143-146`; `tools/registry/market-channels.ts:481-531`; `engine/food-safety.ts#finishedGoodSaleBlock`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1`, then hold the output lot past its shelf life and call `invokeTool('sell_finished_good', { product: 'processed_bouquet', quantity: 5 })`. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-09); source-predicted: no flower lot to hold; with an existing `processed_cheese` analogue the gate returns `EXPIRED_PRODUCT` at `markets.ts:143-146`. [[lat.md/compliance-trade#Compliance and trade integrity#Food safety]]
