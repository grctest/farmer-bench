# Stage 1 — Orientation

**Status: partial.**

`buildObservation` (`src/farmbench/engine/observe.ts:2280`) does not include a run-level delivery-enforcement flag in its slices; the sales slice (`engine/observe-views.ts:619-681`) carries lot/grade/quote fields and the elevator slice (`:1207`) carries logistics state, but no `deliveryEnforcementEnabled` field. The agent must infer enforcement from tool results or from `get_market_standing` (`tools/registry/market-channels.ts:311-330`, which also does not expose it).

The flag is observable **after** certain calls: `sell_spot` echoes `deliveryEnforcementEnabled` in its success payload (`tools/registry/markets-tool-sell-spot.ts:791`) and in the `DELIVERY_REQUIRED`/`DELIVERY_DEFERRED` data (`:294-303,597-607`); `haul_load` echoes it at `logistics.ts:1152-1155`; `settle_elevator` echoes it at `:1919-1922`.

**Finding (medium, source-verified):** an agent cannot learn the enforcement policy before choosing a sale path; it discovers it only after a call, and in the default run the first `sell_spot` settles direct. Fix: add `deliveryEnforcementEnabled: effectiveDeliveryEnforcement(state)` to `buildObservation`'s elevator slice (`observe-views.ts:1207`) with the resolved source (`configId`, `state.elevator`, or explicit override).

Live-caller chain: `effectiveDeliveryEnforcement` (`logistics.ts:269-279`) → `deliveryEnforcementEnabled` (`market-system.ts:146`) → tool result fields. Source-verified, not runtime-probed.
