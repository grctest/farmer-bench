# Stage 4 — Shocks

Verdict: **partially functional**
Evidence: source-verified; no runtime probe.

## Question
Do supplier price shocks, strikes, rationing, substitutes, revised ETAs and retries work without duplicate orders?

## Trace

| Element | Value |
|---|---|
| Public tool/action | `order_input`, `get_input_market`, `get_supply_shocks` (advanced-systems group, `advanced-systems.ts:340`) |
| Registration | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`; `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries` |
| Engine | `src/farmbench/engine/supply-shocks.ts#createSupplyShockSystem`, `#supplyShockPriceMultiplier`, `#rationedSupplyQuantity`, `#activeRationingShock`, `#supplyShockRationingPct`, `#supplyShockSubstitutes` |
| System wiring | `src/farmbench/engine/systems.ts#catalogSystemOptions` line 104 creates `createSupplyShockSystem({...})`; `src/farmbench/engine/systems.ts#createStandardSystems` |
| Order path | `placeInputOrder` reads active shocks, applies rationing to the requested quantity, applies the shock price multiplier to the base quote, then macro coupling |
| Strike/shock draws | `SUPPLIER_STRIKE_PROBABILITY` 0.15 and `SUPPLIER_PRICE_SHOCK_PROBABILITY` 0.2, drawn from the `markets` stream keyed by year/supplier when the supplier policy is exposed and the caller passes the context seed |
| Persisted state | `state.supplyShocks.records`; scheduled input deliveries |
| Observation/alert | `rationingPct`, `substituteUsed`, `priceMultiplier`, `priceShockApplied` on the order result; active-shock rows in status tools |
| Ledger/NAV | shock price changes the prepaid posting; no double posting |
| Invariant | `src/farmbench/engine/state/invariants-advanced-systems.ts#assertAdvancedSystemsState` validates supply-shock state |
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass (shocks are created under `realism_v1`); Executed pass; Effective pass for the shock multiplier/rationing; Observable pass; Settled pass; Repeatable pass (retry after `STOCK_OUT` creates no order because nothing posts on the rejection path).

## Gaps
- The **energy** leg of macro pricing is inert (`macroCouplingReadout` hardcodes `energyMovePct: 0`), so diesel's 0.6 energy beta never moves a quote. This is SB-4 (IB-04/F-03).
- Shock draws require the supplied `seed` option; a caller that omits it silently skips strike/shock. The registry passes the context seed (source-verified in the handler), so the public path is covered; a direct engine caller is not.
