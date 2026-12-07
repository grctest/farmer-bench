# Verification

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime: **not re-probed**.

## What was verified

- Read the non-test Markdown directly under `lat.md/` for supply shocks, counterparty reputation, credit/debt and inputs/upkeep, plus root README/CHANGELOG where relevant.
- Traced `supplyShockPriceMultiplier`, `supplyShockRationingPct`, `activeSupplyShocks`, `rationedSupplyQuantity`, `withSupplierSettlementStanding`, `getInputSupplierReputationScore`, `supplierHoldOnRecord`, `clear_supplier_hold` and `placeInputOrder`.
- Confirmed standard-run shocks are enabled through `runConfig.shockFrequencyMultiplier` (`src/farmbench/engine/supply-shocks.ts:288-300`).
- Confirmed the quote now applies supplier standing at `src/farmbench/tools/registry/market-input-quote.ts:150`; SUP-01 is recorded as a narrower residual readout mismatch, not the stale literal claim.
- Found SUP-02 in the shared substitution helper.

## What was not verified

- No dispatcher or 365-day run was executed; no bun test, check chain or model provider was used.
- Profitability of this persona on seed 42 is **not established**.
- No runtime probe observed an actual shock, hold or substitute delivery.

## rg/grep queries used

- `rationedSupplyQuantity|substituteUsed|supplyShockSubstitutes|substituteRecoveryPct` across `src/farmbench`.
- `supplier.*hold|hold.*supplier|supplierHold|creditHold` across `src/farmbench`.
- `inputAvailability|placeInputOrder|rationedSupplyQuantity|supplyShockPriceMultiplier|0\.8|0\.2|stock cap|stockCap|capacity` in the input-market area.
- `inputMarketQuote|placeInputOrder|quote|order` in the input quote registry.

## Evidence summary

- Stage 1: fully functional at source level.
- Stage 2: fully functional for cap and price.
- Stage 3: fully functional for the supplier-credit hold.
- Stage 4: not functional as substitution (SUP-02).
- Stage 5: fully functional at source level.

Overall: **Partially functional**; economic result **not verifiable** without an authorized fixed-seed probe.
