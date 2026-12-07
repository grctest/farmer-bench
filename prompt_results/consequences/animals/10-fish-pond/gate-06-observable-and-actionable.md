# Gate 6 - Observable and actionable

`get_fish_pond_status`, `POND_WATER_SHORTAGE`, `POND_MORTALITY`, `POND_HEALTH_ALERT`, `POND_CARE_DUE`
and `POND_HARVEST_READY` must disclose cause, ids, deadline and enabling tool in time.

| Trace item | Evidence |
|---|---|
| Status | `fishPondStatus` exposes fingerlings, growth, days remaining, harvest readiness, health, survival, ration, oxygen, disease, condition, water demand, season days (395-446). |
| Notices | `POND_WATER_SHORTAGE`, `POND_OXYGEN_ALERT`, `POND_DISEASE_ALERT`, `POND_MORTALITY` (incl. mass), `POND_HARVEST_READY`, `POND_HEALTH_ALERT`, `POND_CARE_DUE` (1049-1099). Messages name `aerate_fish_pond`/`treat_fish_pond` (1060, 1066). |
| Outlet refusal readout | `fishOutletRefusalAlerts` (observe-alerts.ts:2192-2234). |
| Gap | `addNotice` stores only code+message: no structured `enablingTool`/deadline field (841-854). The refusal readout uses `lotConsumptionBlock`, not `fishLotConsumptionBlock`, so harvested grade-C lots are not alerted (F2). `fishPondStatus.waterLPerAcreToday` reports demand, not delivered litres (F5). |

## Verdict: Partially functional
Notices name causes and ids, and status is rich. Structured enabling-tool/deadline fields and grade-C lot observability are missing.
