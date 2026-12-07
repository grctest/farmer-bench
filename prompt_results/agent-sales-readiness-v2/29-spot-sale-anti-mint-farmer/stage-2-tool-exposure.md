# Stage 2 - Tool exposure

Is `sell_spot` registered, routed by the dispatcher and callable from a fixed-seed run?

## Evidence matrix

| Item | Source symbol | Evidence class | Result |
|---|---|---|---|
| Registry entry | `sellSpotToolEntries` [[src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries]] (order 22, name `sell_spot`, domain `markets`, action `sell_spot`, phase `E`, line 122-131) | source-verified | Exactly one entry |
| Wired into markets tools | imported and spread by markets.ts:128 (`sellSpotToolEntries`) | source-verified | Works |
| Dispatcher route | tool name/action pair is the standard dispatcher key | source-verified | Works |
| Provider-visible prompt hint | `providers/prompt.ts:148` ("sell_spot requires crop === lot.productId ... any caller priceCents is ignored") | source-verified | Works |

## Trace

- One registry entry exists; no duplicate `sell_spot` definition was found.
- The entry is phase `E` (evening), matching the evening market close that produces the quote.
- The handler is the real `invoke` closure; it is not a notice-only stub.

## What is broken/missing

Nothing at this stage. Runtime dispatch was **not re-probed** (no harness run authorized); exposure is source-verified only.
