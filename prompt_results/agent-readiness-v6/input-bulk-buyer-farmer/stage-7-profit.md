# Stage 7 - Profit

Compare bulk, just-in-time, shocked, and overbought strategies through input consumption, work completion, crop sale gates, cash, inventory, and NAV.

Verdict: **Not established** (source-verified economics only; no run).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Cash out | Orders prepay at the quote; refuel draws inventory value or prepaid delivery (`src/farmbench/engine/input-market.ts:900-930`; `src/farmbench/tools/registry/machinery-logistics.ts:1290-1360`). |
| Inventory / NAV | Delivered lots carry the paid value; NAV sums lot values (`src/farmbench/engine/scoring.ts:805-807`), so prepaid -> inventory preserves NAV until consumption. Ungraded fuel lots still count at book value even though machines cannot burn them (F-01), so NAV overstates usable value. |
| Consumption | Fuel burn at work orders (`machineFuelBurnL`, reserve floor), fertilizer and chemical use at field operations. |
| Crop sale gates | Standard sale chain; no input-specific gate. |
| Carry cost | Bounded nightly charge under shocks (`src/farmbench/engine/finance-system.ts:64-113`). |
| Terminal 365-day state | No run executed. |

## Sketch (source-derived, not a run)

Bulk tiers save 2-5% on fuel and 4-10% on inputs; a 25% supplier price shock hits 20% of supplier-days; a 15% strike hits exposed orders. Carry costs 0.01%/night only during shocks. The timing edge is real in the model, but the ungraded-fuel defect means the fuel arm cannot be sustained past the opening stock, and the 120 c/L delivery floor caps the benefit of a dip.

## What a run would need

Seed 1, current ruleset, "standard diversified farm", 365 days, four arms: just-in-time, bulk-on-dip, bulk-overbought, and shock-bridged. Metrics: cash, prepaid, inventory, NAV, work completed, fuel burned, carry and interest paid, crop sale proceeds.
