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

## Enhancement pass

Re-verified against the current tree (source-verified only; runtime not
re-probed):

- `src/farmbench/engine/supply-shocks.ts:60-170` (expiry, active set, price
  multiplier, rationing), `:200-234` (`rationedSupplyQuantity`),
  `:380-514` (revalidation/refund), `:600-654` (shock notices).
- `src/farmbench/engine/input-market.ts:160-204` (`inputAvailability`),
  `:590-829` (`placeInputOrder`), `:895-1022` (scheduled order, prepaid
  ledger, standing settlement, result fields).
- `src/farmbench/tools/registry/market-input-quote.ts:50-222`
  (`inputMarketQuote`).
- `src/farmbench/engine/input-supplier-standing.ts` in full (once-per-order
  settlement marker).
- `src/farmbench/engine/credit.ts:660-819` (`supplierHoldOnRecord` and the
  `supplier_credit` gate).
- Design docs read: `lat.md/events-markets.md#Supply shocks and competitors`
  (`:33-39`).

What could not be re-verified: an actual shock, hold or substitute delivery at
runtime; 365-day profitability. Read/grep queries used:
`rationedSupplyQuantity|substituteUsed|supplyShockSubstitutes`,
`inputAvailability|placeInputOrder`, `supplierHoldOnRecord|supplier_hold`,
`supplyShockExpired|activeSupplyShocks|expireSupplyShocks`.

Evidence-class summary: 3 findings (2 original + 1 new), all
source-verified; 0 committed-artifact, 0 runtime-probed, 0 historical.
