# Stage 1 - Orientation

Source-only: no seed, no probe. Claims **source-verified**.

Tools: `get_machinery_status` (`machinery.ts:655`), `get_input_market` (`markets.ts:1995`), `get_supply_shocks` (`advanced-systems.ts:332`), `get_action_capacity` (`scheduler.ts:192`), `get_observation`.

| Needed before a window | Source | Visible? |
| --- | --- | --- |
| Machine tanks | `get_machinery_status`; `lowFuelReserveObservation` is projected in `observe.ts:239` / `observe-views.ts:4118` (`fuelTankL`, reserve, usable) | Yes |
| Usable fuel above reserve | `src/farmbench/engine/machinery.ts#lowFuelReserveObservation` (`usableL = tank - 5`) | Yes |
| Yard diesel lots | `get_input_market`/`get_inventory` show diesel inventory lots and quantities; the yard structure capacity is on `fuel_tank` (2,000 L) | Yes |
| Pending deliveries | `state.scheduled` fuel_delivery rows surface through `get_observation` scheduled items | Yes |
| Burn demand | `get_action_capacity` (phase hours, machines, crew) plus the work order list | Yes |
| Work windows | Observation work-window alerts (`manage_work_windows`) | Yes |
| Shock warnings | `get_supply_shocks`; `supplyShocks` in the observation (`observe.ts:260`) | Yes |

Evidence matrix: Exposed pass, Reachable pass, Executed pass (pure reads), Effective pass, Observable pass, Settled n/a, Repeatable pass.

Stage verdict: **fully functional**.
