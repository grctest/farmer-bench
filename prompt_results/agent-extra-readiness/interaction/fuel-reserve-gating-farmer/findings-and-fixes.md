# Findings and fixes — fuel-reserve gating farmer (current source)

Severity: MEDIUM = price-authority or recovery-view gap; LOW = clarity/forecast.

| # | Sev | Finding | Evidence |
|---|---|---|---|
| 1 | MEDIUM | Scheduler burn posting ignores delivered/bulk price | source-verified |
| 2 | MEDIUM | Pump refuel bypasses `fuelDeliveryCostCents` | source-verified + runtime-probed |
| 3 | MEDIUM | Resume view omits tank/reserve/enabling tool | source-verified |
| 4 | LOW | No burn forecast in observation/capacity | source-verified |

## MEDIUM-1 — Burn price ignores delivery quote
`scheduler/index.ts#postWorkOrderCosts:1707-1722` uses
`DIESEL_PRICE_CENTS_PER_L * fuelMultiplier` for on-board machines vs
`deliveredFuelPriceCentsPerL` for others. **Fix:** stamp `fuelPriceCentsPerL` on refuel and
pass it to `fuelConsumptionPosting`; keep the fallback.

## MEDIUM-2 — Pump path bypasses the quoter
`tools/registry/machinery-logistics.ts:586-588` charges inline
`fill * (dieselCentsPerL + ELEVATOR_PUMP_PREMIUM_CENTS_PER_L)`.
**Fix:** call `fuelDeliveryCostCents(fill, dieselCentsPerL)` and add the premium separately.

## MEDIUM-3 — Resume view thin (narrowed from stale finding)
`get_work_order_resume:1125` now returns `reason`/`decisionCode` but not tank/reserve/
`refuel`, which `machine-capability.ts:252-264` has. **Fix:** surface those fields.

## LOW-1 — No burn forecast
`buildObservation` and `get_action_capacity` show capacity but no projected litres.
**Fix:** add `fuelBurnForecastL`.

## Non-findings (verified working / now fixed)
- `refuelTank` has live callers (`machinery-logistics.ts:622,709`); fill/clamp is not duplicated inline.
- `FUEL_TANK_RESERVE_L` is consumed by burn clamp, gate, low-reserve notice and observation —
  seed-1 probe `fuelBurnAgainstReserve(10,20)` → applied 5 L, dry true. *runtime-probed.*
- `machineFuelBurnL` reduces the physical tank on the machinery tick (`machinery-system.ts:352-364,409-411`).
- `fuelDeliveryCostCents` prices yard shortfall deliveries and posts cash/prepaid; quote probes above.
- `FUEL_EMPTY` gate refuses work at/below reserve with `refuel` enabling tool.
