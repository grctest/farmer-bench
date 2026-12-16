# diesel - stage trace

Evidence class: source-verified (no runtime probe). Gates E/R/X/F/O/S/P.

## Stage 1 - Catalog identity
All gates pass. `fuel.json#diesel` loads; `dieselQuoteCentsPerL` derives price from catalog + shocks + macro, and no caller price enters a refuel/delivery tool.

## Stage 2 - Delivery pricing
All gates pass. `fuelBulkDiscountRate` selects the highest qualifying tier by delivered volume (no stacking); `fuelDeliveryCostCents` prices delivered litres; the catalog/base price is the floor.

## Stage 3 - Tank bound
Gates: E/R/X/F/O pass; S partial; P pass.

| Claim | Source symbol | Class |
|---|---|---|
| Yard tank cap 2,000 L, reserve 5 L | `src/farmbench/engine/machinery.ts#YARD_TANK_CAPACITY_L`, `#FUEL_TANK_RESERVE_L` | source-verified |
| Overfill is truncated rather than refused | `src/farmbench/engine/machinery.ts#refuelTank` | source-verified |
| Winter swap can destroy litres | `src/farmbench/engine/machinery.ts` (fuel quality swap) | source-verified |

Finding D-01 (Medium): a full-tank winter fuel swap destroys litres; D-03 (Low): an overfill is silently truncated instead of rejected with a specific code; D-02 (Medium): a fractional shortfall throws a harness error rather than a domain rejection.

## Stage 4 - Burn authority
All gates pass. `machineFuelBurnL` derives burn from operation physics and weight; litres debit the persisted tank, never a caller quantity.

## Stage 5 - Shock behaviour
All gates pass. Active supply shocks expire by their own end date (`supply-shocks.ts#expireSupplyShocks`); a past shortage cannot keep taxing quotes.

## Stage 6 - Profit and repeatability
Gates E/R/X/F/O/S pass; P not verified. Finding D-06 (Low): fuel economics are not attributable per enterprise. No fixed-seed run executed.
