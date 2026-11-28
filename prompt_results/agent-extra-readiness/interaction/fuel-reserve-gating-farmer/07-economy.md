# Stage 7 — Economy

**Status: PARTIAL.** Careful buying changes delivered cost, but not burn cost or the
observation's forecast. *Evidence: source-verified + runtime-probed.*

Probe: `fuelDeliveryCostCents(60,120)=8100¢`, `(120,120)=16200¢`, so volume changes the
delivered cash outlay; bulk tiers activate at 500/1000 L. *runtime-probed.*
However the scheduler's regime posting is a flat `DIESEL_PRICE_CENTS_PER_L` charge
(stage 6), so the discount does not flow through to per-operation cost, and
`get_action_capacity`/`buildObservation` publish no projected litres (LOW). No registered
`refuel` path stamps a quote price onto the machine. *source-verified.*

**Fix:** persist the quoted price on refuel and use it in `postWorkOrderCosts`; add
`fuelBurnForecastL` to `get_action_capacity` from active orders and catalog burn rates.
