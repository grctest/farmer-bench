# Stage 6 — Sale call

Call `sellLivestock` through the dispatcher; confirm the engine quote is authoritative and a caller price is rejected.

## Evidence matrix

| Item | Symbol (file:line) | Class | Result |
|---|---|---|---|
| Handler | `registry-livestock.ts#sellLivestock` (2661-2991) | source-verified | Works |
| Registered action | `LIVESTOCK_ACTION_HANDLERS.sell` (3401), `MANAGE_LIVESTOCK_ACTIONS` includes `sell` (3367) | source-verified | Works |
| Engine price authoritative | 2694-2745, 2903-2915 | source-verified | Works |
| Caller price handling | 2683-2693, 2965 (`ignoredArgs`) | source-verified | Ignored, not rejected |
| Counterparty | no counterparty/contract path (comment 2680-2682) | source-verified | Works |

## Trace

The handler reads `priceCentsPerHead`/`priceCentsPerKg` only to report them as ignored; settlement uses the engine quote. This is a deliberate no-counterparty path.

## Agent view

- **Works:** a caller cannot set its own revenue.
- **Broken:** the price arguments are admitted and silently ignored instead of rejected. The product-sale path (`registry-livestock-sales.ts:435-447`) returns `INVALID_SALE` for the same kind of argument, so the two livestock outlets behave inconsistently and an agent may believe its price was used.
- **Fix:** reject price arguments with an explicit code (mirroring `PRODUCT_PRICE_ARGS`) or drop them from the schema.
