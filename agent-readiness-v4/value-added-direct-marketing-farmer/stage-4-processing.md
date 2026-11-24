# Stage 4 — Processing (v4)

**Works.** `process_value_added_batch` computes yield, labour/energy charges and proportionally consumes source inventory (`src/farmbench/engine/value-added-processing.ts:397-478`); `process_harvest_lot` trims loss and upgrades grade into a separate lot (`src/farmbench/engine/postharvest.ts:216-247`). Withdrawal is checked against source product (`value-added-processing.ts:371`, `src/farmbench/engine/food-safety.ts:65`).

**Fixed since v3 (F-13).** Output quantities are quantized: `outputKg = Math.max(1, Math.round(consumedKg * profile.yieldRatio))` (`value-added-processing.ts:411`) and `keptKg = Math.round(...)` (`postharvest.ts:216`), so finished lots satisfy the safe-integer quantity invariant (`src/farmbench/engine/state/invariants.ts:975`) and no longer crash phase close. Finished-good book value now derives from the consumed source lot plus posted labour/energy (`outputValueCents = consumedValueCents + totalCostCents`, `src/farmbench/engine/value-added-processing.ts:417-424`), with `NO_PROVENANCE` rejecting an unvalued source (`:417-418`); the line price is what a conforming batch may *realise on sale*, not a mint at booking time (F-04 FIXED, strengthened). Fully consumed lots are pruned (`src/farmbench/engine/storage-logistics.ts:292`).

**Fix (residual).** N-1: add tool-only tests driving all five lines with tool-produced raw lots.
