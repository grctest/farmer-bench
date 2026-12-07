# Stage 4 - Shelf life and spoilage

Finished butter lots carry a 45-day shelf life; the Night pass spoils an expired batch, applies one 60% haircut and posts a cash-neutral write-down.

## Evidence matrix

| Gate | Evidence | Source symbol (file:line) | Class |
|---|---|---|---|
| Executed | `advanceProcessingNight` in the nightly pass | `src/farmbench/engine/labor-system.ts:76`, `:500` | source-verified |
| Shelf life | 45 days stored on the batch | `value-added-processing.ts:75`, `:799-800` | source-verified |
| Expiry | `now >= produced + shelfLifeDays`, once | `value-added-processing.ts:931-938` | source-verified |
| Haircut | 0.6 of lot value | `value-added-processing.ts:294`, `:946-986` | source-verified |
| Ledger | `losses` debit / `inventory` credit; cash-neutral | `value-added-processing.ts:954-973` | source-verified |
| Effective | sale gate returns `EXPIRED_PRODUCT` | `value-added-processing.ts:443` | source-verified |
| Observable | spoilage alert; status marks spoiled + disposal tool | `observe-alerts.ts:1987-2005`; `tools/registry/value-added-processing.ts:184-189` | source-verified |
| Recoverable | `dispose_expired_finished_good` at a posted cost | `value-added-processing.ts:1003-1077` | source-verified |

## Trace

- Trigger: Night domain pass (`labor-system.ts:500`).
- Mutation: `spoiled: true`, value ×0.4, write-down (`value-added-processing.ts:974-999`).
- Observation: spoilage and 7-day pending-expiry alerts (`observe-alerts.ts:1961-2025`).
- NAV: reduced lot value read by scoring after the Night pass (labor before scoring, `tick.ts:33-50`).

## Economics

With a 45-day life, a held lot can spoil up to eight times in a year; timely sales matter. Disposal adds a cost on top of the haircut.

## Stage verdict

Fully functional.
