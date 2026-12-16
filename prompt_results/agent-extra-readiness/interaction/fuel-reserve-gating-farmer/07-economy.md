# Stage 7 - Economy

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- Bulk discounts are real and non-stacking: `FUEL_BULK_DISCOUNT_TIERS` (1,000 L at
  5%, 500 L at 2%) plus `FUEL_DELIVERY_FEE_CENTS_PER_L` (15 cents) in
  `src/farmbench/engine/fuel-pricing.ts`; delivered price is
  `dieselQuoteCentsPerL` before `deliveredFuelPriceCentsPerL`.
- Active supply shocks and macro coupling move the diesel quote before delivery
  (`lat.md/machinery-labor.md#Fuel and logistics`).
- Fuel quality stamps raise burn (`fuelQualityUpliftPct`,
  `stampMachineFuelQuality`) and a contaminated lot is gated at exits
  (`fuelLotExitGate`), so cheap bad fuel is a real trade-off.
- The reserve gates dispatch, so running the tank low changes throughput (stage 5).

## What is broken or missing

- The bulk tier is computed per transaction on the purchased quantity; a farm that buys 600 L twice gets the 2% tier twice instead of the 5% tier for 1,200 L, and the burn re-prices at its own quantity (stage 2). The discount is not conserved from purchase to consumption.
- The double expense (stage 6) corrupts the apparent cost of fuel, so the "careful bulk buying lowers real cost" comparison cannot be trusted from the books alone.

## Fix

- Price fuel at acquisition (one delivered price per lot) and carry that lot price through burn via FIFO lots (the diesel inventory already has lots), instead of re-deriving a tier from each burn's litres. Fixing stage 6 is a prerequisite.
