# Gate 4 - Propagating

Real callers reach crops, livestock, milking/cooling, other fields, neighbours,
energy/power and shared capacity.

## Verified propagation (source-verified)

- **Fields/crops:** irrigation writes field soil water (and per-zone soil water
  on zoned fields), reaching emergence, water stress and yields.
- **Livestock:** `stockWaterOutage`/`waterAvailabilityForHerd` connect the water
  system to livestock reserves and mortality; a failed pump blocks dependent
  orders.
- **Milking/cooling:** dairy tank cooling uses the same power/water availability
  seams; a power outage reaches the tank temperature through the cooler.
- **Other fields:** a shared well's capacity is per-field right/well, and
  `pumpDependentOrdersGate` scope can cover all fields when no field id is
  supplied.
- **Neighbours:** drift/runoff complaints and the water-setback breach path
  escalate through the neighbour complaint authority.
- **Energy/power:** pumping energy posts to utilities; grid outage/load shedding
  reduce pivot/cooler ability through `POWER_LOAD_SHEDDING_MODE`.
- **Shared capacity:** orders consume crew/machine slots.

## Verdict

Propagation is real; the one broken link is drought-damage -> lot price (F1).
