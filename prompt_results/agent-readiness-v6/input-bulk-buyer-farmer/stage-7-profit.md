# Stage 7 — Profit

Verdict: **not verifiable** economically; **partially functional** technically
Evidence: source-verified; no runtime probe.

## Question
Do bulk, just-in-time, shocked and overbought strategies differ through consumption, work completion, sale gates, cash, inventory and NAV?

## What source proves
- Every purchase posts real cash and carries the same value as inventory, so NAV is neutral at purchase; the strategy differences come from unit price (bulk tier, shock, standing), carrying charges, and the risk of blocked consumption.
- Bulk tiers: yard diesel 2% at 500 L / 5% at 1,000 L (`FUEL_BULK_DISCOUNT_TIERS`); input tiers from catalog supplier policy.
- Carrying cost exists only under active supply shocks (`inventoryCarryChargeNight`), capped at 100,000 cents/night.
- The diesel grade defect (IB-1) blocks machine consumption of restocked yard fuel, which directly undermines any bulk-fuel strategy: the cheaper litres cannot be burned.
- Prepaid orders convert to inventory exactly once at delivery, and cancellation forfeits only the seed restocking fee.

## What source cannot prove
Whether any particular timing strategy beats just-in-time on a fixed seed. That needs an authorized fixed-seed 365-day run, which was not performed; generic reference profitability is not assumed.

## Technical repeatability
Order → deliver → consume cycles repeat; rejected orders (`STOCK_OUT`, `INSUFFICIENT_FUNDS`, `TANK_FULL`) leave state unchanged.
