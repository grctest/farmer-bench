# Stage 4 - Shelf life and spoilage

Finished freezing lots carry a 180-day shelf life; the Night pass spoils an expired batch, applies one 60% haircut and posts a cash-neutral write-down. Unlike the 365-day canning line, this path is exercisable inside a 365-day season.

## Evidence matrix

| Gate | Evidence | Source symbol (file:line) | Class |
|---|---|---|---|
| Executed | `advanceProcessingNight` in the Night pass | `src/farmbench/engine/labor-system.ts:76`, `:500` | source-verified |
| Shelf life | 180 days on the batch | `value-added-processing.ts:112`, `:799-800` | source-verified |
| Expiry | `now >= produced + shelfLifeDays`, once | `value-added-processing.ts:931-938` | source-verified |
| Haircut | 0.6 of lot value | `value-added-processing.ts:294`, `:946-986` | source-verified |
| Ledger | `losses` debit / `inventory` credit; cash-neutral | `value-added-processing.ts:954-973` | source-verified |
| Effective | sale gate returns `EXPIRED_PRODUCT` | `value-added-processing.ts:443` | source-verified |
| Observable | spoilage alert; status marks spoiled + disposal | `observe-alerts.ts:1987-2005`; `tools/registry/value-added-processing.ts:184-189` | source-verified |
| Recoverable | `dispose_expired_finished_good` | `value-added-processing.ts:1003-1077` | source-verified |
| NAV durability | Night runs before scoring | `tick.ts:33-50`, `:106-118`; `scoring.ts:565-569` | source-verified |

## Trace

- Trigger: Night domain pass (`labor-system.ts:500`).
- Mutation: `spoiled: true`, value ×0.4, write-down (`value-added-processing.ts:974-999`).
- Observation: spoilage and 7-day pending-expiry alerts (`observe-alerts.ts:1961-2025`).

## Economics

At 180 days a held lot can spoil up to twice in a year; the 60% haircut plus disposal charge makes holding past expiry strictly value-destroying.

## Stage verdict

Fully functional.
