# Stage 04 — Weather and thermal: good and bad

## Scope

Persisted temperature/humidity/ventilation/density drive `heatIntakeFactor`;
reduced intake flows to gain/welfare; heat event visible before mortality;
ventilation/water changes persisted thermal state next tick.

## Evidence matrix

| Gate | Result | Evidence class | Notes |
|---|---|---|---|
| Exposed | Pass | source-verified | `manage_livestock action:microclimate (airflowHours)`, `action:shelter (shelterKind)`, `manage_water`; `get_herd_status` climate block |
| Reachable | Pass | source-verified | phase `M/A/E` |
| Executed | Pass | source-verified | `heatFactorForHerd` called by `herdDiscipline` (all herds) and `thermalReserveForHerd` in the tick |
| Effective | Pass | source-verified | intake 1→0.7 from 32→38 °C, humidity uplift, +0.12 airflow relief, −0.15 crowding, −0.1 water outage; relief share 0.3 for swine; feeds gain and finalize |
| Observable | Partial | source-verified | `heatDanger`/`thi`/`ventilationAirflowHours` in herd detail; **no reforecast heat-window alert for swine** (only layer/feedlot/broiler) |
| Settled & durable | Pass | source-verified | `ventilationAirflowHours` persisted; `thermalFactor` persisted on herd |
| Repeatable | Pass | source-verified | same formula per tick |

## Trace

| Layer | Detail | Symbol | Evidence |
|---|---|---|---|
| Tool / schema | `microclimate {airflowHours}`; `shelter {shelterKind}`; `water` | `livestock.ts` description, `registry-livestock.ts` | source-verified |
| Handler | persists `ventilationAirflowHours`/`shelterKind` on herd | `manage_livestock` | source-verified |
| Engine | `heatIntakeFactor` overlays airflow/density/water on the 32→38 °C band; `heatFactorForHerd` adds shelter relief (swine share 0.3) | `livestock-ration.ts:831-1070` | source-verified |
| Night tick | `thermalReserveForHerd` + `herdDiscipline` compute `thermalFactor`; `finalizeHerdTick` applies to gain; mortality/health penalties scaled | `livestock-tick.ts:240-300,857-870` | source-verified |
| Persisted state | `ventilationAirflowHours`, `shelterKind`, `thermalFactor`, `waterQuality.frozenFraction` | `HerdState` | source-verified |
| Observation | `herdClimateProjection` publishes `thi`, `heatDanger`, `thermalThreshold`, `heatCeilingC`, `heatFertilityCeilingC` | `observe-views.ts:6262-6285` | source-verified |
| Ledger / NAV | thermal loss enters `heatLossCents`/`realizedLossCents`; mortality via `settleMortality` | `livestock-tick.ts` | source-verified |

## Findings

- **SW-08 (Low)** — no swine forecast heat window in `observe-alerts.ts`;
  swine only see the current day's `heatDanger`.
- **SW-05 (Medium)** — crowding for heat uses the species cap, not the
  assigned facility's design capacity.

## Verdict

**Effective.** The persisted thermal levers demonstrably change intake, gain
and welfare in the same tick; the missing swine forecast alert is a
notification gap (SW-08), not a failure of the thermal model.

