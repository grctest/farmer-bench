# Gate 06 — Observable and actionable

Storm, incident, reserve, power and structure observations disclose cause, ids and enabling recovery in time.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Storm code | STRUCTURE_STORM_DAMAGE observation | src/farmbench/engine/infrastructure-assets.ts#STRUCTURE_DAMAGE_EVENT_IDS |
| Incident alerts | Playbook alerts with actions | src/farmbench/engine/emergency-response.ts#incidentAlerts |
| Reserve alert | Low-generator-reserve alert | src/farmbench/engine/power-system.ts#lowGeneratorReserveAlert |
| Water status | Pump/failed ids observable | src/farmbench/engine/water-operations.ts#waterSystemStatus |
| Build observation | Agent-visible state builder | src/farmbench/engine/observe.ts#buildObservation |
| Gelling notice | Cold-grade risk notice | src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL |
| Greenhouse fault | Fault observation + debit | src/farmbench/engine/greenhouse-climate.ts#GREENHOUSE_FAULT_RESIDUAL_DEBIT_CENTS |
| Outage report | Outage visible to agent | src/farmbench/engine/power-system.ts#reportGridOutage |
| Failed flag | Failed-asset disclosure | src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor |
| Repair tools | Repair entries visible | src/farmbench/tools/registry/machinery-repair.ts#repairStructureToolEntries |

Verdict: Pass — cause, ids and enabling tools are disclosed.

Evidence class: source-verified
