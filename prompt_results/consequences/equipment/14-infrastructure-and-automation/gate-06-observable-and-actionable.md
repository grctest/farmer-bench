# Gate 06 — Observable and actionable

Due, failed, water, predation, automation-condition and reserve states disclose cause,
ids, deadlines and recovery in time; sensor-drift actionability is partial.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Status tools surface infrastructure, drainage, power, sensors and enterprise state | `src/farmbench/tools/registry/infrastructure.ts#get_infrastructure_status`, `#get_drainage_status`, `#get_power_status`, `src/farmbench/tools/registry/info-economy.ts#get_sensors` |
| Registration/availability predicate | Alert-to-tool map registers recovery per notice code | `src/farmbench/engine/observe-alerts.ts#INFRASTRUCTURE_FAILED` → `repair_infrastructure_asset`; `IRRIGATION_POWER_UNAVAILABLE` → `get_power_status` |
| Handler | Observation builder assembles cause, severity, ids and deadline | `src/farmbench/engine/observe.ts#buildObservation` |
| Engine mutation | All alerts derive from persisted stamps, never caller flags | `src/farmbench/engine/automation-assets.ts#automationAssetConditionAlerts`, `src/farmbench/engine/predation.ts#predationAlerts` |
| Scheduler/Night caller | Night passes publish drainage-maintenance, waste, power and automation notices | `src/farmbench/engine/automation.ts#runNightAutomations` (`NOTICE-DRAINAGE-MAINTENANCE`, `IRRIGATION_POWER_UNAVAILABLE`) |
| Persisted state | Condition, overdue days and noise multipliers published to views | `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier`, `#sensorResidualCents` |
| Observation/alert | Low-generator-reserve alert fires before outage cascade | `src/farmbench/engine/power-system.ts#lowGeneratorReserveAlert` |
| Recovery action | Every mapped alert names its tool: repair, clear, service, refuel, guard | `src/farmbench/engine/observe-alerts.ts` (enabling-tool map) |
| Buyer/disposal gate | Residual values and market multipliers visible before sale decisions | `src/farmbench/engine/info-sensors.ts#sensorResidualCents`, `#marketSensorMultiplier` |
| Ledger/NAV settlement | Enterprise and NAV views expose maintenance debt and energy revenue | `src/farmbench/tools/registry/diversification.ts#get_enterprise_status` |
| Drift actionability | PARTIAL — noise is published via advice, but no drift alert with enabling recalibration tool was traced | PARTIAL |

Verdict: Partially functional
Evidence class: source-verified
