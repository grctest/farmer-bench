# Stage 2 — Flag source

Design intent: a single run-level source should decide delivery enforcement, escalate-only from the caller.

**Status: broken — two gates disagree. (source-verified)**

`deliveryEnforcementEnabled` (`src/farmbench/engine/market-system.ts:146-177`) is the engine authority: explicit `true` wins (`:154`), `state.configId === 'standard'` returns true (`:155`), `state.elevator !== undefined` returns true (`:156`), as do config/location flags (`:157-175`). A default opening state has `configId:'standard'` (`engine/scenario.ts:544`) and no `elevator`, so this helper returns **true**.

`hasDeliveryInfrastructure` (`tools/registry/markets-tool-sell-spot.ts:74-89`) is a narrower second gate: it checks `state.elevator`, `configId.includes('delivery')` and state flags — **not** `configId === 'standard'`. `sell_spot` computes `noHaulInfrastructure = !hasDeliveryInfrastructure(state) && input['enforceDelivery'] !== true` and then `enforceDelivery = noHaulInfrastructure ? false : effectiveDeliveryEnforcement(...)` (`:224-229`). In the default run the first condition holds, so `enforceDelivery` is forced **false** even though the engine helper says true. The escalate-only wrapper (`logistics.ts:273-279`) is bypassed by this short circuit.

**Finding (high, source-verified):** the default `--seed 1` run silently takes the deferred/direct branch. Fix: delete `hasDeliveryInfrastructure` and the `noHaulInfrastructure` short circuit (`:74-89,224-229`) and call `effectiveDeliveryEnforcement(state, input['enforceDelivery'])` unconditionally; if a no-infrastructure opt-out is still wanted, single-source it in a shared helper.

Live chain: `sell_spot` (`:224-229`) → `hasDeliveryInfrastructure` (`:74`) / `effectiveDeliveryEnforcement` (`logistics.ts:273`) → `deliveryEnforcementEnabled` (`market-system.ts:146`).
