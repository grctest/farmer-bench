# Stage 5 — Shocks (v4, seed 1)

**Missing by default.** F-09 is unchanged: `src/farmbench/engine/systems.ts#catalogSystemOptions:69-103` returns no shock system unless `rulesetId === 'realism_v1'` (`:81`), so `createSupplyShockSystem` (`supply-shocks.ts:309`) never runs in a standard scoring run. `state.supplyShocks` is undefined and `get_supply_shocks` is empty. No price shock, rationing, strike, or shock revalidation occurs on the default public path.

**Works only under opt-in.** When `realism_v1` is selected, `supplyShockPriceMultiplier`, `rationedSupplyQuantity`, and `supplyShockRationingPct` (`supply-shocks.ts:131`) are wired through `input-market.ts:586-591`. But yard-fuel pricing bypasses them entirely (F-04), so even the opt-in run does not transmit shocks to fuel bought through the depot.

**Agent impact.** Riding out shocks on inventory cannot be exercised in standard; this is the single largest reason purchase timing is cosmetic. Requires a comparability decision and golden review per `lat.md/design-decisions.md#Comparability contracts`. Source-verified, runtime not re-probed.
