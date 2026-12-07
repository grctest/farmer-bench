# Stage 5 - Shelf life and spoilage

Fixed evidence: seed 42, current ruleset, 365 days. Ledger delta: **not re-probed**.
Status: **works** (rejection text has one wrong enabling tool; F61-3).

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
| --- | --- | --- | --- |
| Spoilage share | `SHELF_LIFE_SPOILAGE_SHARE = 0.6` | `src/farmbench/engine/value-added-processing.ts:294` | source-verified |
| Nightly driver has a live caller | `advanceProcessingNight` called from the night passes | `src/farmbench/engine/labor-system.ts:500` | source-verified |
| Expiry computed from produced day + shelf life | `now >= produced... + shelfLifeDays` | `src/farmbench/engine/value-added-processing.ts:933` | source-verified |
| Write-down posted once | cash-neutral losses/inventory entry, batch marked `spoiled` | `src/farmbench/engine/value-added-processing.ts:954` | source-verified |
| Sale gate blocks expired | `batch.spoiled === true -> EXPIRED_PRODUCT` | `src/farmbench/engine/value-added-processing.ts:443` | source-verified |
| Gate enforced on cash outlets | `sell_direct` and `sell_product` and specialty | `src/farmbench/tools/registry/market-channels.ts:810`; `src/farmbench/tools/registry/markets.ts:203`; `src/farmbench/tools/registry/markets-specialty.ts:967` | source-verified |
| Rejection names a tool | `EXPIRED_PRODUCT` -> `get_food_safety_status` | `src/farmbench/tools/registry/market-channels.ts:820` | source-verified |

## Trace

Each Night, `advanceProcessingNight` finds active batches whose `producedDay + shelfLifeDays` has passed, posts one 60% inventory write-down to losses, and flips `spoiled`. Any sale outlet then refuses the lot with `EXPIRED_PRODUCT` before a price is posted.

## What works

An expired bouquet cannot mint cash: the gate runs before settlement and the write-down is posted once. This closes the prompt's "hold past shelf life" probe by source inspection.

## What is broken

The `sell_direct` rejection points the agent at `get_food_safety_status`, but the actual recovery is `dispose_expired_finished_good`. The 40% residual book value is intentionally cleared by disposal, not by the haircut.

## Fix

In `market-channels.ts:820`, map `EXPIRED_PRODUCT` to `dispose_expired_finished_good`. Regression: after expiry, both selling and re-selling are refused and the only successful next action is disposal.
