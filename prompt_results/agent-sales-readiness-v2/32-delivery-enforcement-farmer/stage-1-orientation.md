# Stage 1 — Orientation

Design intent: `tools#Observations` and `marketing-channels#Direct channels` require the run-level enforcement setting and buyer delivery requirement to be visible before a call.

**Status: partial. (source-verified)**

`buildObservation` (`src/farmbench/engine/observe.ts`) has no run-level delivery-enforcement field; the sales slice (`engine/observe-views.ts:615-681`) carries lot/grade/quote fields and the elevator slice carries logistics state, but neither exposes `deliveryEnforcementEnabled`. `get_market_standing` (`tools/registry/market-channels.ts:311`) also omits it. The flag is observable **after** certain calls: `sell_spot` echoes `deliveryEnforcementEnabled` in its success payload (`markets-tool-sell-spot.ts:791`) and in `DELIVERY_REQUIRED`/`DELIVERY_DEFERRED` data (`:294-303,597-607`); `haul_load` echoes it at `logistics.ts:1152`; `settle_elevator` at `:1919`.

**Finding (medium, source-verified):** an agent cannot learn the policy before choosing a sale path; it discovers it after a call, and in the default run the first `sell_spot` settles direct. Fix: add `deliveryEnforcementEnabled: effectiveDeliveryEnforcement(state)` plus its source (`configId`, `state.elevator`, override) to the observation elevator slice.

Live chain: `effectiveDeliveryEnforcement` (`logistics.ts:273`) → `deliveryEnforcementEnabled` (`market-system.ts:146`) → tool result fields.
