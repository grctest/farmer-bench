# Stage 4 - Shelf life and spoilage

Finished cheese lots carry a 60-day dated shelf life; the Night pass marks an expired batch spoiled, applies one 60% value haircut, and posts the matching cash-neutral write-down.

## Evidence matrix

| Gate | Evidence | Source symbol (file:line) | Class |
|---|---|---|---|
| Executed | `advanceProcessingNight` runs in the nightly domain pass | `src/farmbench/engine/labor-system.ts:76`, `:500` | source-verified |
| Shelf life | batch stores `shelfLifeDays = 60` (cheese) | `value-added-processing.ts:63`, `:799-800` | source-verified |
| Expiry | `now >= produced + shelfLifeDays` marks spoiled once | `value-added-processing.ts:931-938` | source-verified |
| Haircut | `SHELF_LIFE_SPOILAGE_SHARE = 0.6` applied to lot value | `value-added-processing.ts:294`, `:946-953`, `:977-986` | source-verified |
| Ledger | debit `losses`, credit `inventory` by the haircut; cash-neutral | `value-added-processing.ts:954-973` | source-verified |
| Single write-down | only batches `!spoiled` are expired; next night is a no-op | `value-added-processing.ts:933-940` | source-verified |
| Effective | sale gate returns `EXPIRED_PRODUCT` for a spoiled batch | `value-added-processing.md` stage 5; `finishedGoodSaleGate` `:443` | source-verified |
| Observable | spoilage alert names `get_value_added_status`; status marks the lot spoiled and points to disposal | `src/farmbench/engine/observe-alerts.ts:1987-2005`; `registry/value-added-processing.ts:184-189` | source-verified |
| Recoverable | `dispose_expired_finished_good` removes lot + batch at a posted cost | `value-added-processing.ts:1003-1077` | source-verified |
| NAV durability | scoring reads the reduced `lot.valueCents` after the Night pass (labor before scoring) | `tick.ts:33-50`, `:106-118`; `scoring.ts:565-569` | source-verified |

## Trace

- Trigger: Night domain pass inside the `labor` tick system (`labor-system.ts:486-501`).
- Engine mutation: batch `spoiled: true`, lot value ×0.4, ledger write-down (`value-added-processing.ts:974-999`).
- Persisted state: `batches[].spoiled`, reduced `inventory[].valueCents`.
- Observation: `value_added:spoilage` alert and pending-expiry alerts at 7 days (`observe-alerts.ts:1961-2025`).
- Ledger/NAV: losses +0.6×value, inventory -0.6×value; NAV inventory falls by the same amount.
- Invariants: generic non-negative and ledger-balance checks (`state/invariants.ts:117-203`).

## Economics note

At 60 days and a 365-day horizon a cheese lot can spoil roughly six times over if held; a well-run line sells inside the window. The write-down is 60% of book value and the disposal charge is additional (`food-safety.ts` `LOT_DISPOSAL_COST_CENTS`), so holding past expiry is strictly value-destroying.

## Stage verdict

Fully functional.
