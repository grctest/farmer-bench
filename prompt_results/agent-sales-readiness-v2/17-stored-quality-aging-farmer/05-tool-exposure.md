# Stage 5 - Tool exposure: can the agent invoke storage and drying tools before a sale?

## What the loop needs

`manage_storage`, `store_grain`, `aerate`, `dry_batch`, bin status and `sell_spot`/`settle_elevator` must all be registered and reachable from the public dispatcher, with enabling tools named on failures.

## Source trace

- `manage_storage` (`src/farmbench/tools/registry/storage.ts:2336-2398`) dispatches: `prep_bin`, `assign_bin_observer`, `bait`, `bin_prep_status`, `enter_bin`, `dry_batch`/`dry`, `aerate`, `hold_flowers`, `protect_clamp`, `refuel_dryer`, `move`, and the default `estimate` (`estimateStorage`, line 2094).
- `store_grain` (`storage.ts:2400-...)` assigns a lot to a structure with capacity/condition checks.
- Sale tools: `sell_spot` (`markets-tool-sell-spot.ts`), `settle_elevator` (`logistics.ts:1411-2146`), `deliver_to_coop` (`community.ts`), forward delivery in `marketing-contracts.ts`.
- The tool schema fallback registry (`src/farmbench/tools/input-schema-fallbacks.json`) admits storage/sale argument aliases; unknown keys are echoed as ignored by handlers.

## What works

Every action needed by the loop is registered and dispatched; failures name an enabling tool (e.g. `DRYER_BROKEN` -> `repair_infrastructure_asset`, `NO_DRYER_FUEL` -> `manage_storage refuel_dryer`, `ELEVATOR_REJECTED` -> `manage_storage dry_batch`).

## What is broken or missing

- `manage_storage action=estimate` reports drying economics but no expected grade after drying, so the agent cannot see that drying an aged lot will not recover its grade (Stage 4).
- The estimate is per-call; there is no combined "hold vs dry vs sell" view (see the moisture audit, F-14-05).

## Fix

Add `projectedGradeAfterDrying` and `projectedSaleValueCents` to the estimate response using `grainGradeAfterDrying` and `settledLotPriceCents`.
