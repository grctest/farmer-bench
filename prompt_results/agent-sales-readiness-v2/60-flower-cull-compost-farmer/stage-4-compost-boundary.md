# Stage 4 - Compost boundary

- Status: **dead/missing feedstock path**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `src/farmbench/engine/manure-storage.ts#buildCompostPile` (862-933), `#COMPOST_FINISHED_SHARE` (104), `#COMPOST_TURNS_REQUIRED` (102), `#COMPOST_CURE_DAYS` (103), `#turnCompost` (936), caller `src/farmbench/tools/registry/manure-storage.ts:307`.

## What works

- `buildCompostPile` draws feedstock from a manure-storage facility's stored mass (`facility.levelKg`), debits the herd pool and storage together, and refuses insufficient inventory or a full windrow book.
- Finished mass is bounded by `COMPOST_FINISHED_SHARE = 0.55`: `finishedKg = floor(feedstock × 0.55)` and `lostKg` is the difference, so compost cannot be created from nothing.
- Curing requires `COMPOST_TURNS_REQUIRED = 3` turns and `COMPOST_CURE_DAYS = 60` days (`:651`), and turning books real labour (`turnCompost`).

## What is broken

There is no flower-cull feedstock path: `buildCompostPile` accepts only a manure facility and stored manure, never a flower/cull inventory lot. A cull flower lot cannot enter a windrow, so the compost boundary of this lens does not exist - the nearest owner is the manure/compost path.

## Fix

Extend `buildCompostPile` with an optional inventory feedstock (flower cull lot id + kg) that is consumed through `consumeInventoryQuantity` and added to `feedstockKg`, keeping the finished share and turn/cure rules. The cull lot debit must be real inventory, not a readout.
