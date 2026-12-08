# Stage 3-5: Outage handling, purchased input and energy cost

## Evidence matrix

| Gate | Public surface | Registration / availability | Handler | Engine mutation | Night caller | Persisted state | Observation / alert | Ledger / NAV | Source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Outage report | `report_grid_outage` | `operations.ts:783` | `reportGridOutage` | sets `gridUp:false`, `outageDaysRemaining`, cause | storms/events also call it | `extendedSystems.power` | `ALREADY_OUT`/`PRECONDITION_FAILED`, powerAvailable in data | none directly | `engine/power-system.ts:227-306`; `tools/registry/operations.ts:783-819` | source-verified |
| Outage night | `advancePowerNight` | Night tick | burns generator fuel | decrements remaining, restores grid, consumes fuel | `engine/automation.ts:797` | power state, notices | `OUTAGE_FUEL_EXHAUSTED` notice | posts `utilities`/`cash` fuel cost | `engine/power-system.ts:342-415` | source-verified |
| Purchased input | `order_input` on `electricity` | catalog product | catalog buy | inventory/cash | none | inventory lot | catalog row | posts cash | `catalog/data/products/utility.json:5-16` | source-verified |
| Energy cost | `irrigationEnergyCostCents` | engine helper | called at irrigation completion | records `IrrigationEventState.costCents`/`energyKwh` | none | `water.irrigationEvents` | event data | energy cost booked with irrigation | `engine/water-rights.ts:800-816, 1770-1806` | source-verified |

## Trace

- Outage handling mutates real state. `reportGridOutage` is bounded 1..30 days, refuses a second report while out unless `extend`, records a cause, and recomputes the availability bucket (`engine/power-system.ts:227-306`). `advancePowerNight` burns generator fuel per carried night and posts a real `utilities`/`cash` cost (`:342-415`). Storm outages enter through `reportStormGridOutage` from the event system (`:443-453`; `engine/events.ts:1143, 1249`).
- However, an outage is only economically consequential when a generator asset or power-dependent automation exists. With no power seam, the agent can report an outage; the report itself creates the power record (`gridUp: false`), so `powerAvailable` then returns false until the grid is restored, blocking automation and export settlement, but with no automation assets and no export meter there is no load or cash to shed. This is a partial mechanic rather than a full loop.
- Electricity is a catalogued **purchased input only**: `utility.json` has a single `electricity` product with a 12 c/kWh base price and no sale/credit field (`catalog/data/products/utility.json:5-16`). There is no catalog sale row for power.
- Irrigation energy is a real cost: at irrigation completion the engine computes pumping kWh and `costCents` from the well, applied depth and tariff and persists them on the irrigation event (`engine/water-rights.ts:1770-1806`). The cost is therefore cost-only; nothing credits it back.
