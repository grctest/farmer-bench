# Stage 8 — Settlement and evidence

**Status: value is real and observable, but per-sale reconciliation is left to the agent.**

The `sell_spot` success payload (`tools/registry/markets-tool-sell-spot.ts:751-819`) reports `priceCentsPerUnit`, `effectivePriceCentsPerUnit`, `grade`, `grossRevenueCents`, `revenueCents`, `frictionCents`, `netRevenueCents`, `paidQuantity`, `scaleShrinkQuantity`, `deliveryEnforcementEnabled`, and — when relevant — `buyer`, `queuedBu`, `queueWaitHours`, `queueCostCents` and `rankedDestinations`. Cash is recomputed from the ledger at `:667-674` and `:698-705`, and `recordBuyerSale` updates buyer standing at `:636-640`. These are real cash, inventory and standing mutations.

Committed evidence (not a probe run in this audit): `docs/reference/scripted-year-baseline.json:47-74` records the seed-1 `pulse_grain_sale` scenario as `completed`, `ledgerBalanced: true`, `targetValueFlowCents: 46000`, with `sell_spot` returning `OK`. `README.md:3` records the seed-1 scripted year at −20,105,289c profit and notes the reference check guards profitability flags.

**Finding (medium, source-verified):** the tool does not emit an explicit reconciliation artifact tying `grossRevenueCents - frictionCents - queueCostCents` to the observed `spotQuoteCentsPerUnit` and the actual ledger delta. By contrast, `settle_elevator` publishes `settlementTicket` and `settlementCents` and fails closed on variance (`logistics.ts:1838-1863`). Fix: add `reconciliation: { quoteCentsPerUnit, expectedCashDeltaCents, actualCashDeltaCents, varianceCents }` to the `sell_spot` payload, using `accountBalanceCents` before and after.

**Probe note:** no fixed-seed dispatcher probe was completed in this audit, so no runtime cash delta is claimed. All evidence above is source-verified or explicitly cited committed baseline data.

Live-caller chain: `sell_spot` success path (`:751-819`) → `recordBuyerSale` (`:636`) → ledger (`postLedgerEntry` at `:650,681`) → reference case (`scripted-year-baseline.json:47`).
