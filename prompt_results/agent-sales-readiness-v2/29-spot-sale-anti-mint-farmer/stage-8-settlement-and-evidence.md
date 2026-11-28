# Stage 8 — Settlement and evidence

Design intent: `tools#Observations` and `finance#Night settlement` require the value to be observable and real over a 365-day season.

**Status: value is real and observable; per-sale reconciliation is left to the agent. (source-verified + committed-artifact)**

The `sell_spot` success payload (`tools/registry/markets-tool-sell-spot.ts:751-819`) reports `priceCentsPerUnit`, `effectivePriceCentsPerUnit`, `grade`, `grossRevenueCents`, `revenueCents`, `frictionCents`, `netRevenueCents`, `paidQuantity`, `scaleShrinkQuantity`, `deliveryEnforcementEnabled`, and when relevant `buyer`, `queuedBu`, `queueWaitHours`, `queueCostCents`, `rankedDestinations`. Cash is recomputed from the ledger (`:667-674`, `:698-705`) and `recordBuyerSale` updates standing (`:636-640`).

Committed evidence (not a probe): `docs/reference/scripted-year-baseline.json` `mechanicScenarios` `pulse_grain_sale` (seed 1) records `sell_spot OK`, plus a per-lens counterfactual `29-spot-sale-anti-mint-farmer` (seed 3, positive cash delta, `pass:true`).

**Finding (medium, source-verified):** no explicit reconciliation artifact ties `grossRevenueCents − friction − queueCost` to `spotQuoteCentsPerUnit` and the actual ledger delta. `settle_elevator` instead publishes a ticket and fails closed on variance (`logistics.ts:1838-1863`). Fix: add `reconciliation:{quoteCentsPerUnit,expectedCashDeltaCents,actualCashDeltaCents,varianceCents}` to the payload using `accountBalanceCents` before/after.

**Probe note:** no dispatcher run was executed, so no runtime cash delta is claimed. Evidence is source-verified or explicitly committed-artifact.

Live chain: success path (`:751-819`) → `recordBuyerSale` (`:636`) → ledger (`:650,681`) → reference case.
