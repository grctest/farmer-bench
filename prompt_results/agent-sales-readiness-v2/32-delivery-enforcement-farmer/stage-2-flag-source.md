# Stage 2 — Flag source

**Status: broken — two gates disagree.**

`deliveryEnforcementEnabled` (`src/farmbench/engine/market-system.ts:146-177`) is the engine authority: an explicit `true` override wins (`:154`), `state.configId === 'standard'` returns `true` (`:155`), `state.elevator !== undefined` returns `true` (`:156`), as do several config/location flags (`:157-175`). A default opening state has `configId:'standard'` (`engine/scenario.ts:544`) and no `elevator` field, so this helper returns **true**.

`hasDeliveryInfrastructure` (`tools/registry/markets-tool-sell-spot.ts:74-89`) is a second, narrower gate: it checks `state.elevator`, `configId.toLowerCase().includes('delivery')` and selected state flags, but **not** `configId === 'standard'`. `sell_spot` computes `noHaulInfrastructure = !hasDeliveryInfrastructure(state) && input['enforceDelivery'] !== true` and then `enforceDelivery = noHaulInfrastructure ? false : effectiveDeliveryEnforcement(state, input['enforceDelivery'])` (`:224-229`). In the default run the first condition is true, so `enforceDelivery` is forced to **false** even though the engine helper would say true.

The escalate-only wrapper `effectiveDeliveryEnforcement` (`logistics.ts:269-279`) correctly refuses a caller `false`, but it is bypassed by the `sell_spot` short circuit.

**Finding (high, source-verified):** the default `--seed 1` run silently takes the deferred/direct branch in `sell_spot`. Fix: delete `hasDeliveryInfrastructure` and the `noHaulInfrastructure` short circuit (`:74-89,224-229`) and call `effectiveDeliveryEnforcement(state, input['enforceDelivery'])` directly; if a "no physical infrastructure" opt-out is still desired, encode it in one shared helper used by both the engine and the tool.

Live-caller chain: `sell_spot` (`:224-229`) → `hasDeliveryInfrastructure` (`:74`) and `effectiveDeliveryEnforcement` (`logistics.ts:269`) → `deliveryEnforcementEnabled` (`market-system.ts:146`). Source-verified, not runtime-probed.
