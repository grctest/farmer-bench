# diesel - FarmBench individual-entity readiness audit

Input: `diesel` fuel product. Prompt: `prompts/plan-prompt/input-12-diesel.md`.
Persona record: seed `1` (fixed), ruleset `realism_v1`, canonical opening `standard`,
365-day horizon. No live provider, no dispatcher probe.

## Verdict

- Overall: **Partially functional**
- Technical support: the diesel catalog row loads, bulk tiers apply only to
  delivered volume (1,000 L / 5%, 500 L / 2%, no stacking), delivery cost is
  15c/L, `refuelTank` bounds the 2,000 L yard tank with a 5 L reserve, per-operation
  burn comes from machine physics, and active shocks expire on their end date.
  Tank edge cases (winter swap, fractional shortfall, silent overfill truncation)
  and burn pricing remain open.
- Economic viability: **not established**.

## Stage index (section 3)

All stages with matrices are in [stages.md](stages.md).

| # | Stage | Result |
|---|---|---|
| 1 | Catalog identity | fully functional |
| 2 | Delivery pricing | fully functional |
| 3 | Tank bound | partially functional |
| 4 | Burn authority | fully functional |
| 5 | Shock behaviour | fully functional |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Entity anchors (source-verified)

- `src/farmbench/catalog/data/products/fuel.json#diesel`.
- `src/farmbench/engine/fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS` (1,000 L 5%,
  500 L 2%), `#FUEL_DELIVERY_FEE_CENTS_PER_L` (15), `#DIESEL_PRICE_CENTS_PER_L`
  (120 fallback), `#fuelBulkDiscountRate`, `#fuelDeliveryCostCents`.
- `src/farmbench/engine/machinery.ts#refuelTank`, `#YARD_TANK_CAPACITY_L` (2,000),
  `#FUEL_TANK_RESERVE_L` (5), `#machineFuelBurnL`.
