# Stage 3 - No cash for cull

- Status: **mint-guard works; the cull outlet itself is unreachable**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `#qualityAdjustedPriceCents`, `#gradeMultiplier` (744), `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`, `#lotGradeHoldQuarantineBlock` (537), `#UNSOUND_LOT_GRADES` (477), `src/farmbench/tools/registry/market-channels.ts#sell_direct` (`:704-796`, `:895-921`).

## What works

- A cull lot takes the 0.65 haircut in `settledLotPriceCents`, and a zero market quote stays zero - booked value or a caller mark cannot lift it.
- The dispatcher refuses a cull lot at `florist_direct` with `UNACCEPTED_GRADE` (accepted list excludes cull) and routes a refused lot to the once-keyed forced-sale disposal rather than cash.
- `UNSOUND_LOT_GRADES` includes `cull`, so `lotConsumptionBlock` returns `UNSOUND_LOT` for a cull lot at every raw-lot outlet.

## What is broken

`flower_cull` is the channel that accepts `cull`, yet the same `sell_direct` call runs `lotConsumptionBlock` on the raw lot (`market-channels.ts:895-921`) before settlement, so a cull lot is refused as unsound even at the cull channel. The only cull-accepting outlet cannot process its only accepted grade - the cull branch is dead, not a priced disposal.

## Fix

In the dedicated cull channel (or a dedicated disposal tool), bypass only the grade-soundness component of the block while keeping hold/residue/quarantine/traceability checks, and settle at the cull price with a posted disposal cost. Alternatively remove `cull` from `UNSOUND_LOT_GRADES` and keep donation blocked by accepted-grade gates.
