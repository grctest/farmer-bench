# Findings and fixes - `extension_bulletin`

## EXT-A1 - Three-day lag is not attached to a decision deadline (Medium)

- Evidence: The bulletin lags 3 days (`src/farmbench/engine/info-network.ts:62-70`) with no deadline check in the advice path (`src/farmbench/engine/market-advice.ts`).
- Fix: Attach the nearest decision deadline and warn when the reply lands after it.
- Positive regression: A request before a spray window warns about the lag.
- Negative regression: A request with no deadline is unchanged.
