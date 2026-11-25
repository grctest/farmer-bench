# Stage 6 — Input-market wiring

The supplier shock probabilities and shared fuel quote must fire on the live quote path.

## What works

- `SUPPLIER_PRICE_SHOCK_PROBABILITY = 0.2` and `SUPPLIER_PRICE_SHOCK_PCT = 25` (`input-market.ts:54-57`) are drawn on the `markets` stream and applied through `supplierQuotedUnitPriceCents` in `placeInputOrder` (`:661-677`). v1's "live fuel path ignores re-quote" gap is fixed: `[src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL]` (`:819-855`) applies catalog base × fuel shock multiplier × macro coupling, and `refuel`/yard-fuel/scheduled delivery all use it (`tools/registry/machinery-logistics.ts:214-225,531-553,612-628`). `[[lat.md/machinery-labor#Inputs and upkeep]]`

## What is broken or missing for an AI agent

- Supplier price shocks require `supplier.price_shock_events === true` (`input-market.ts:661`); only `fuel_terminal` has the flag, while `coop_standard` (which covers fertilizer/seed) has `null` (`catalog/data/products/manifest.json:46-108`). The persona's fertilizer supplier can never fire a supplier price shock.
- Macro coupling prices the energy leg at 0: `macroAdjustedUnitPriceCents` is called without `energyMovePct` (`input-market.ts:652-656`, comment `:641-643`), so the diesel energy beta never applies.
- Shock-driven rationing/re-quotes require `state.supplyShocks`, absent in standard (Stage 2), so the supplier shock is the only live re-quote in a default run — and only for diesel via `order_input`/`refuel`.

## How to fix

- Flag (or add) fuel/fertilizer suppliers with `price_shock_events` and sourced provenance; pass a priced `energyMovePct` or remove the dead energy betas; enable catalog shocks in standard so the shared diesel multiplier has records to apply.

## Evidence

- `input-market.ts:54-57,641-677`; `machinery.ts:819-855`; `tools/registry/machinery-logistics.ts:214-225,531-553,612-628`; `manifest.json:46-108`.
- Probe unrun (EIO); gating verified by catalog + source.
