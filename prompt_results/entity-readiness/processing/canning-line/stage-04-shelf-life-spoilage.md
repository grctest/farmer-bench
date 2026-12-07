# Stage 4 - Shelf life and spoilage

Canning lots have a 365-day shelf life, so the Night spoilage path is correct but is not expected to fire within a single 365-day season.

## Evidence matrix

| Gate | Evidence | Source symbol (file:line) | Class |
|---|---|---|---|
| Executed | `advanceProcessingNight` in the Night pass | `src/farmbench/engine/labor-system.ts:76`, `:500` | source-verified |
| Shelf life | 365 days on the batch | `value-added-processing.ts:89`, `:799-800` | source-verified |
| Expiry | `now >= produced + shelfLifeDays`, once | `value-added-processing.ts:931-938` | source-verified |
| Haircut | 0.6 of lot value, cash-neutral write-down | `value-added-processing.ts:294`, `:946-986` | source-verified |
| Effective | sale gate returns `EXPIRED_PRODUCT` | `value-added-processing.ts:443` | source-verified |
| Observable | spoilage + pending alerts | `observe-alerts.ts:1961-2025` | source-verified |
| Recoverable | dispose path | `value-added-processing.ts:1003-1077` | source-verified |

## Analysis

A lot produced on day d of year y expires at ordinal `y*365 + d + 365`. With day in 1..365, that is at or after the end of the 365-day horizon starting at day d. Consequently a single-season run will not observe spoilage unless the run crosses into the next year with an old lot. The mechanic is correct (`:931-938`) but the path is effectively unexercised in the fixed evidence setup. F-CANNING-06 (Low) records this as a coverage gap, not a defect.

## Stage verdict

Functional; spoilage path correct but not exercised inside one season.
