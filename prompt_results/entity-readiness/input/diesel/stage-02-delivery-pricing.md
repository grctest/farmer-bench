# Stage 2: Delivery pricing

## Evidence matrix

| Gate | Observation | Symbol (file:line) | Evidence class |
| --- | --- | --- | --- |
| Bulk tiers | ≥1000 L 5%, ≥500 L 2%, else 0 | `engine/fuel-pricing.ts:14-34` | source-verified |
| Delivery cost | `litres·(base+fee) − round(gross·tier)` | `fuel-pricing.ts:42-55` | source-verified |
| Volume-only tier | tier chosen from `litres`, not from price or value | `fuel-pricing.ts:26-34` | source-verified |
| Price floor | `base = max(DIESEL_PRICE_CENTS_PER_L, dieselCentsPerL)` | `fuel-pricing.ts:52` | source-verified |
| Tool use | `fuelDeliveryCostCents(litres, dieselCentsPerL)` | `machinery-logistics.ts:960,1187,1288` | source-verified |

The tier is a pure function of delivered litres and the discount is applied to the gross (litres × (base + fee)). A caller cannot raise the discount by inflating a price, and the base is floored at the published 120c/L.

The floor is silent: passing a shocked price *below* 120 is clamped up rather than rejected, so a caller that expects a low quote silently pays the base. This is safe against a price exploit but not reversible.

**Stage 2 verdict: Fully functional** (with the silent-floor caveat DIE-03).
