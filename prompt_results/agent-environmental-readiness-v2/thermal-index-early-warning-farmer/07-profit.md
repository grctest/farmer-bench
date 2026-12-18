# Stage 7 - Profit

## Assessment

- Thermal stress costs real money: heat drives mortality, health, yield and
  conception; cold adds a wind-chill health/mortality penalty that shelter
  reduces. Mitigation (shelter, barn, ventilation, water heating, ration) also
  costs money, so timely response has genuine value.
- The cold side is fully live and consequential. The heat side is split across
  three rules (H1): it is priced from 32 C dry-bulb in the tick, from THI ~74 in
  fertility, and the THI-80 predicate is dead. An agent cannot yet price "how
  much margin before losses" on the humid day where it matters most.
- No fixed-seed 365-day run was executed for this audit, so no runtime profit
  claim is made. Reference seeds are unprofitable
  (`docs/reference/scripted-year-baseline.json`) - **committed-artifact**. The
  thermal counterfactual in `COUNTERFACTUAL_LENSES` is a generic herd
  healthy/weak patch, not a thermal test (Medium, M5), so the committed
  evidence does not show that early warning pays.

## Assessment of the edge

The indices are not cosmetic - they run in the tick (cold), in the reads (both)
and in fertility (THI). The early-warning half of the persona is still the
weakest link: one heat rule, a run-seeded forecast margin, species thresholds
and a warning-keyed response action would complete the loop. Today the agent's
best edge is cold-side shelter/water response and layer/feedlot/broiler heat
preparation; the humid-heat and cold pre-warning signals are missing or
unreliable.
