# Stage 6 — Shock cover (v4)

**Fixed since v3 (F-03).** `supplyShockPriceMultiplier(records, 'fuel', 'diesel')` now scales scheduler burn cost (`src/farmbench/engine/scheduler/index.ts:1162-1166`), and `src/farmbench/engine/supply-shocks.ts:383-410` now treats `kind: 'fuel_delivery'` like `input_delivery` for rationing, refunding undelivered prepaid cash and emitting a notice. The catalog's `shock-fuel-rationing` is no longer inert; pre-buying fuel now has a shock-bridging payoff. Source-verified, runtime not re-probed.

**Residual.** The refuel purchase quote itself still uses the hardcoded 120c/L path (`machinery-logistics.ts:250,534`), so the shock is reflected at burn and delivery rationing but not in the quoted unit price (F-09). No fuel-shock warning appears in observation (F-05).

**Fix.** Quote fuel through the shared catalog/shock/macro helper; see `findings-and-fixes.md#F-09/#F-05`.
