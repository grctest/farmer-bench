# Stage 6 — Sale call

Call `sellLivestock` through the dispatcher; confirm the engine quote is authoritative and a caller price is rejected.

## Evidence matrix

| Item | Symbol (file:line) | Class | Result |
|---|---|---|---|
| Registered action | `MANAGE_LIVESTOCK_ACTIONS` `sell` (3367); handler map (3401) | source-verified | Works |
| Engine price authority | registry-livestock.ts:2694-2745, 2903-2915 | source-verified | Works |
| Caller price | 2683-2693, 2965 (`ignoredArgs`) | source-verified | Ignored, not rejected |

## Trace

Settlement uses the engine cull quote. Price arguments are echoed as ignored.

## Agent view

- **Works:** an agent cannot set cull revenue.
- **Broken:** the price arguments are admitted rather than rejected (same as prompt 45 F45-1), so the response must be read carefully.
- **Fix:** reject them explicitly, matching the product outlet.
