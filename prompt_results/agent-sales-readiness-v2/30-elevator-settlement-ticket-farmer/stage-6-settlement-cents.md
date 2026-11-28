# Stage 6 — Settlement cents

Design intent: a published calculator should agree with the number the ticket pays.

**Status: posted cash matches the ticket; the published calculator has no live caller, but its object form was recently aligned. (source-verified)**

`elevatorSettlementCents` (`src/farmbench/engine/elevator.ts:274-289`) has two forms: the numeric legacy formula `max(0, quantity × price − discount − drying)` (`:283-288`), and an object form that now delegates to `buildSettlementTicket(input).netCents` (`:280-282`) — a partial fix over the older sweep, which claimed both forms were stale. A full caller search finds no internal callers: the symbol appears only at its definition and public re-exports (`public/engine.ts:476`, `public/engine-markets.ts:38`). The live path uses `sellSpotLot` plus separate dockage/queue posts (`logistics.ts:1764-1821`) and the ticket at `:1838`.

**Finding (low, source-verified; partially resolved):** the numeric overload still omits inspection, bin-mixing, mycotoxin and queue lines and has no live caller, so an agent can recompute a stale amount. Fix: remove the numeric overload from the public barrel or require a `SettlementTicketInput`.

The amount that lands in cash is `settlementTicket.netCents`, verified by `cashPosted` (`logistics.ts:1844-1850`) and persisted at `:1868-1880`.
