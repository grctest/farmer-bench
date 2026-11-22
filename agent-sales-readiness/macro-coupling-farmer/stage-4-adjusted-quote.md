# Stage 4 — Adjusted quote

This stage verifies that the beta actually multiplies a real supplier quote and that the result is an honest cents value, not a number printed in a response. The math is live and its output flows into cost: the commodity beta is applied to the shock-adjusted catalog base inside `placeInputOrder`. The energy half of the formula is unreachable (Stage 2), and the coefficients themselves remain provisional with no calibration band.

## What works

- `macroAdjustedUnitPriceCents` (`src/farmbench/engine/input-market.ts:79-102`) validates safe cents and finite moves (`:85-88`), passes through `null` or unknown indices (`:89-91`), applies `1 + (βc·commodityMove + βe·energyMove)/100` (`:92-97`), and rejects unsafe/negative results, flooring at one cent (`:98-101`). It is used, not advisory-only.
- The input to the helper is the **real supplier quote**: `shockQuotedCents = Math.round(product.base_price.amount_cents × priceMultiplier)` (`input-market.ts:605-612`), where the multiplier comes from `supplyShockPriceMultiplier` (`:605-609`). The macro adjustment is applied to that amount (`:624-628`) and then adopted as `unitPriceCents` (`:631`).
- The quote is not cosmetic: `grossCostCents = unitPriceCents × fulfillable` (`:660`), `costCents = grossCostCents − discountCents` (`:679`), and that cost is what gets checked against cash (`:687-696`) and posted (`:768-780`). The agent sees the effective quote and the move in `order_input` result data (`unitPriceCents` at `:833`, `commodityMovePct` at `:837`). [[lat.md/enterprise-economics#Chains and sale paths]]
- Supplier price shocks compound correctly on the macro quote through `supplierQuotedUnitPriceCents` (`:642-647`, helper at `:169-191`): the seeded shock is applied *after* the commodity beta, so the two effects are additive rather than one overwriting the other.

## What is broken or missing for an AI agent

- **F-01 (continues)** — the `βe·energyMove` term at `:95` is always zero because no caller supplies `energyMovePct` (Stage 2). For diesel, chemical and fertilizer this discards the larger of the two published loadings.
- **F-03/F-05 — uncalibrated coefficients.** The table is declared "provisional … pending Lane A calibration" (`input-market.ts:28-35`) and the catalog rows that feed it carry `confidence: "low"` provenance (e.g. `fertilizer.json:12-15`, `fuel.json:17-20`). Unlike the revenue bands in [[lat.md/validity#Calibration and performance]], no calibration band asserts that a 1% corn move produces the published pass-through in cash terms.
- **No visual pre-trade confirmation.** Because the helper has no read-only caller, the adjusted quote can only be discovered by placing the order; Stage 1's `get_input_market` gap applies here too.

## How to fix

1. Wire the energy move (Stage 2 fix 1) so the `:95` term is live, then add a seeded test asserting the exact cents for a known base/move pair (e.g. corn +10% → fertilizer quote `base × (1 + 0.035)` with energy 0, and diesel quote `base × (1 + 0.01 + 0.6·energyMove)`).
2. Add the betas to the calibration evidence set (`src/farmbench/validity/calibration.ts` domains named in [[lat.md/validity#Calibration and performance]]) with a published band, and route the low-confidence catalog provenance through `assertSourceRegister` / `PROVISIONAL_REGISTER` ([[lat.md/catalog-domains#Registers and realism data]]).
3. Expose the same helper through the read-only quote tool from Stage 1 so the computed quote is confirmable before cash is committed.

## Evidence

`input-market.ts:28-43,79-102,169-191,605-647,660,679,687-696,768-780,824-851`; catalog provenance in `products/fertilizer.json:12-15`, `products/fuel.json:17-20`. Runtime seeded probe unavailable (environment EIO), see folder README.
