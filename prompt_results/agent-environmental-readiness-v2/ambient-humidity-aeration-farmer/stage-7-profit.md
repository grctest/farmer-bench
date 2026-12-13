# Stage 7 - Profit: does a fixed-seed year reward weather-aware aeration?

## What works (source-verified)

- The decision has real economics: aeration costs a fixed fan rate per hour and can lower moisture (raising value, clearing the wet clock, cutting spoilage), while drying burns metered fuel and can only be run within capacity. On a dry day the equilibrium is low and aeration is cheap drying; on a humid day the same call can raise moisture.
- The results settle in cash and lot value, so a good or bad call is measurable.
- A paired lens is registered: `lotLens('ambient-humidity-aeration-farmer', 'grain lot storage value', {110k, US No.1}, {35k, sample}, ['aerated','humid'])`
  (`src/farmbench/runner/lifecycle-drivers-environmental.ts`).

## What is broken or missing

- **The paired lens is a proxy.** It patches lot value/grade instead of running aerate-on-dry-air vs aerate-on-humid-air (or aeration vs drying) over a season; no evidence shows weather-aware operation is rewarded.
- **No advice or guard for bad air,** so the "weather-aware" edge is entirely on the agent to compute from raw T/RH; a humid-day aeration is a silent loss.
- Heat dockage cannot occur (Stage 5), so the "avoid heat damage" half of the profit story is untestable.
- Fan cost is a fixed constant per hour, independent of power price or outage state.

## How to fix

1. Add a paired driver/test on one seed: dry-day aeration vs humid-day aeration (and vs dryer) and assert terminal NAV/cash/lot grade.
2. Publish a per-day aeration advisory (`equilibriumMoisturePct`, `wetting`) with the enabling tool.
3. Make heat damage reachable and priced (Stage 5).
4. Tie fan cost to live power availability/price.
