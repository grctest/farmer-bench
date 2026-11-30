# Gate 06 — Observable and actionable

Storm, flood, spoilage, outage, water and incident states disclose cause, ids and the
enabling recovery tool in time, except fuel-quality states which do not exist.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Status tools surface structures, bins, drainage, power and sensors | `src/farmbench/tools/registry/infrastructure.ts#get_structure_status`, `src/farmbench/tools/registry/infrastructure.ts#get_power_status`, `src/farmbench/tools/registry/info-economy.ts#get_sensors` |
| Registration/availability predicate | Alert-to-tool map registers the enabling tool per notice code | `src/farmbench/engine/observe-alerts.ts#STRUCTURE_STORM_DAMAGE` → `repair_structure`; `FLOOD_ASSET_DAMAGE` → `protect_flood_assets` |
| Handler | Observation builder assembles cause, severity, ids, deadline and enabling tool | `src/farmbench/engine/observe.ts#buildObservation` |
| Engine mutation | Alerts derive from persisted stamps, never from caller labels | `src/farmbench/engine/power-system.ts#lowGeneratorReserveAlert`, `src/farmbench/engine/water-operations.ts#waterOpsAlerts` |
| Scheduler/Night caller | Night passes publish incident, gelling, reserve and cold-exposure notices | `src/farmbench/engine/emergency-response.ts#incidentAlerts`, `src/farmbench/engine/machinery-system.ts#FUEL_GELLING_RISK`, `src/farmbench/engine/observe-alerts.ts#FUEL_RESERVE_LOW` |
| Persisted state | Notices carry day/yearIndex/machineId; storm damage pct published per structure | `src/farmbench/engine/observe-views.ts#stormDamagePct`, `src/farmbench/engine/observe.ts#stormDamagePct` |
| Observation/alert | Barn-hygiene, predation and cold-exposure alerts name recovery before loss is terminal | `src/farmbench/engine/predation.ts#predationAlerts`, `src/farmbench/engine/observe-alerts.ts#MACHINE_COLD_EXPOSURE` → `lay_up_machine` |
| Recovery action | Every mapped alert names its tool: repair, sandbag, refuel, lay-up, calibrate | `src/farmbench/engine/observe-alerts.ts` (enabling-tool map) |
| Buyer/disposal gate | Bin safety and spoilage surfaced before sale decisions | `src/farmbench/tools/registry/infrastructure.ts#get_bin_safety_status` |
| Ledger/NAV settlement | Financial and NAV views expose repair debt and outage cost | `src/farmbench/engine/scoring.ts#computeNav` |
| Fuel-grade observability | MISSING — no fuel-quality or contamination alert exists | MISSING |

Verdict: Partially functional
Evidence class: source-verified
