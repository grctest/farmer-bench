# Verification - diesel

## Read
- `lat.md/` non-test Markdown + root `README.md`/`CHANGELOG.md` (shared, once).
- `prompts/plan-prompt/input-12-diesel.md` in full.
- Source anchors: `catalog/data/products/fuel.json`,
  `engine/fuel-pricing.ts` (tiers, delivery fee, bulk rate, diesel base),
  `engine/machinery.ts` (`refuelTank`, tank constants, `machineFuelBurnL`,
  `dieselQuoteCentsPerL`, `deliveredFuelPriceCentsPerL`),
  `engine/supply-shocks.ts#expireSupplyShocks`.

## Configuration
seed `1` (declared), `realism_v1`, canonical opening, 365-day horizon.

## Not done
No tests, check chain, live provider or dispatcher probe (no authorization).

## Result
Overall **Partially functional**; pricing and burn authority are source-live; tank
edge cases remain open.
