# Stage 5 — Settlement path

**Status: cash posts at `sellSpotLot`; enforcement controls whether that call is reached.**

In the unenforced/default branch, `sell_spot` settles directly at the offer: it resolves a lot, computes `effectivePrice` from the engine quote (`tools/registry/markets-tool-sell-spot.ts:206-215,522-575`) and calls `sellSpotLot` (`:613-635`), which posts cash and consumes inventory (`engine/markets.ts:857-927`). No delivery, work order or ticket is required. Friction is deducted at `:643-675`.

In the enforced branch, cash can still be posted by `sell_spot` when the lot is already at the elevator (`:282-285,357-360`), or the tool refuses and asks for `haul_load`/`scheduleHaul` (`:286-331`). `settle_elevator` is the ticket cash writer for hauled grain (`logistics.ts:1764-1799,1838-1908`).

**Finding (high, source-verified):** because of the stage-2 flag disagreement, the default run's `sell_spot` takes the direct-settlement path even though `deliveryEnforcementEnabled(state)` would be true. The "cash only at the delivered ticket" property therefore does not hold by default; it holds only when the caller sets `enforceDelivery:true` or the state carries `elevator`/delivery-config flags. Fix: apply the shared enforcement gate before the `sellSpotLot` call so an enforced run cannot reach direct settlement with an undelivered lot.

Live-caller chain: `sell_spot` (`:613-635`) → `sellSpotLot` (`markets.ts:794`) → ledger (`:905-910`); enforced alternative via `settle_elevator` (`logistics.ts:1764`). Source-verified, not runtime-probed.
