# Findings and fixes - supplier-standing shock-hedger farmer

Source-only audit; no runtime probe.

## No new findings reproduced

The five-stage loop re-checked against current source passes its gates:

- Standing: `getInputSupplierReputationScore` (`src/farmbench/engine/reputation.ts:372`) is written once per settled order by `recordInputSupplierStanding` (`:390`) through `withSupplierSettlementStanding` (`src/farmbench/engine/input-supplier-standing.ts:19`).
- Shock: `rationedSupplyQuantity` (`src/farmbench/engine/supply-shocks.ts:202`) and `supplyShockPriceMultiplier` (`:113`) drive both the order (`src/farmbench/engine/input-market.ts:735`) and the quote (`src/farmbench/tools/registry/market-input-quote.ts:150`), so the SUP-01 quote/order mismatch is not reproduced.
- Hold: `clear_supplier_hold` (`src/farmbench/tools/registry/finance-credit.ts:1210`) clears a persisted hold that blocks `supplier_credit` (`src/farmbench/engine/credit.ts:805`).
- Substitution and expiry: bounded recovery (`supply-shocks.ts:202`) and clock-filtered active shocks (`:88`).

Residual risks (not findings, for the next runtime probe): the hold is credit-scoped rather than a general procurement block; substitute recovery raises the same product's cap rather than swapping SKUs. Both are consistent with the engine's documented design.
