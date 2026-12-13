# Stage 7 - Economy

Prompt stage 7: does careful bulk buying and reserve management lower real cost
and change throughput?

## What works

- **Bulk buying is real.** `fuelDeliveryCostCents` applies 5% off at >= 1000 L
  and 2% at >= 500 L (`fuel-pricing.ts:13-18`, `42-58`), and the delivery fee
  is per litre, so one large yard delivery is cheaper per litre than several
  small ones. The diesel base price is the catalog/macro/shock quote, so timing
  a purchase when the price is low also matters
  (`dieselQuoteCentsPerL`, `machinery.ts:1491-1520`).
- **Reserve management changes throughput.** A machine at or below the 5 L
  reserve is refused at dispatch with `FUEL_EMPTY` and can be paused mid-work
  (`machine-capability.ts:293-305`, `machinery-system.ts:598-606`), so keeping
  tanks above the reserve is the difference between a machine that dispatches
  and one that does not.
- The economic levers are visible: the observation publishes the diesel quote
  and low-reserve count (`observe.ts:228-254`), and the refuel result publishes
  the effective cents per litre and quoted delivery (`machinery-logistics.ts:1170-1205`).

## What is broken or missing

1. **The cost signal is distorted by FR-01.** Because one litre is charged at
   refuel and again at burn, the recorded fuel cost of a season is roughly
   double the real delivered cost, so an agent (or a scorer) cannot tell
   whether bulk buying helped from the books alone.
2. **Reserve management cannot prevent the phase's work (FR-02).** The floor
   caps the tank draw but does not stop the order for that phase, so the
   throughput effect of the reserve is weaker than the cost model assumes.
3. **No marginal-cost readout for delivery size.** The agent can compute the
   discount from the constants, but no tool reports "deliver N L: total,
   per-litre, savings vs today" before ordering; `refuel` only prices the
   shortfall it decides on.

## Fix

- Fix FR-01 so the ledger reflects one charge per litre; then bulk-buying
  decisions are measurable.
- Make the reserve a work gate (FR-02).
- Add a `quote_fuel_delivery` read (or extend `get_inventory`) that prices a
  requested litre amount through `fuelDeliveryCostCents` and shows the tier
  saving.
