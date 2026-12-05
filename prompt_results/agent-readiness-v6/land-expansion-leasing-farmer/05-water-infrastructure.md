# 5 Water & infrastructure — Fully functional at source level (source-verified)

| Tool | Handler → engine |
|---|---|
| `buy_water_right` (tools/registry/water.ts:246), `get_water_status` (:111), `test_well` (:448) | `acquireWaterRight` (water-rights.ts:222): field-scoped, priorityYear, expiry year+max(1,years), well 0.65 efficiency; feasibility `checkIrrigationFeasibility:640` (rights volume/flow via `wellCapacityMm`, energy 1.8kWh/ML @12c); order-time gate shared `assertIrrigationOrderGates` (field-work-irrigation-gates, per lat) |
| `install_tile` (field-work.ts:1259) | `tile-drainage.ts:installTile:161`; drainage coefficient derated by failed ditch/culvert/lane (`effectiveDrainageCoefficientMmPerDay`, lat land-water#Drainage); blowout `repairTileBlowout:588` |
| `winterise_irrigation` (field-work.ts:471), `get_winterisation_status` (infrastructure.ts:506), `repair_burst_pipe` (:566) | `winterisationStatus` (water-rights.ts:959) overdue past deadline; `burstPipeOutcome:991` 65,000c vs winterise 6,000c; burst is physical: `pipeBurstIrrigationGate` refuses irrigation until repair; `clearBurstFromField` prevents double-charge (lat-verified in source flow) |
| `register/inspect/repair_infrastructure_asset`, `get_infrastructure_status` | `infrastructure-assets.ts`: `advanceInfrastructureNight:3093` (rolled nightly via `automation.ts:runNightAutomations:509 ← scheduler/index.ts:2041`), `infrastructureBlocksField:1216` enforced in scheduler (`scheduler/index.ts:911,1179,1562,1642`), `COLD_STORE_FLOOD_PROTECTION_FACTOR=0.5` (:131, used :1724) — prompt-note symbol verified live |
| `get_power_status`, `report_grid_outage` | `power-system.ts:advancePowerNight:342` called from runNightAutomations (`automation.ts:807`); generator fuel/outage notices |

Observation/recovery: failed assets name kind+repair tool (lat:
infrastructureFieldGate); pump-dependent Night recheck emits blocked code
once/field/day. Deterministic repair costs from engine profiles, no caller
price arg traced.
