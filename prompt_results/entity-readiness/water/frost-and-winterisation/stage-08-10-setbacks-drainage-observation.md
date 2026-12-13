# Stages 8-10: setbacks, drainage interaction, observation & alerts

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime **not re-probed**; all rows source-verified.

## Stage 8 - Setbacks and environmental gates

`fieldWaterSetbackCheck` (`src/farmbench/engine/water-rights.ts:1393-1429`):
well `<30 m` & `>15 mm`; water `<10 m` & `>20 mm`; house `<15 m` & `>25 mm`;
`efficacyFactor = 0.7` on any breach, else 1.

Consumed at both ends of the pass:
- order time: `assertIrrigationOrderGates`
  (`src/farmbench/tools/registry/field-work-irrigation-gates.ts:85-141`), shared
  by `irrigate_field`, `schedule_irrigation` and `schedule_fertigation`;
- settlement: `applyIrrigateCompletion` folds `setback.efficacyFactor` into
  `deliveryFactor` (`water-rights.ts:1821-1834`).

Setback distances come from `fieldSetbackDistancesFromFeatures` /
`withFieldSetbacks` (`water-rights.ts:1440-1469`) and can be supplied by the
water tool, so they are not an uncalled reader.

`fieldWaterBudgetView` (`water-rights.ts:2118-2194`) **is** a live advisory
reader: `get_field_status` calls it at
`src/farmbench/tools/registry/observability.ts:637`. It never writes state
(pure reads of rights, wells, events, clock). The prompt's "no production
caller" premise is stale; the view is correctly read-only, not dead
(**WF-04** in the prior run is closed as doc drift).

Stage verdict: **fully functional**.

## Stage 9 - Drainage interaction

Irrigation and drainage mutate the same `field.soil.waterMm`:
- `tileDrainageForSoilWater` (`src/farmbench/engine/tile-drainage.ts:229-243`)
  removes excess above the retention-adjusted field capacity; Night soil flux is
  the sole writer (`agronomy-field-weather.ts:315-320`,
  `src/farmbench/engine/soil.ts#updateSoilWithFlux`).
- `effectiveDrainageCoefficientMmPerDay` (`tile-drainage.ts:185-203`) multiplies
  design coefficient by condition, blowout `x0.15`, blocked outlet `x0.25`,
  outlet control and the persisted `assetServiceFactor`.
- `setDrainageOutlet` (`src/farmbench/engine/water-operations.ts:698-...)` and
  `setDrainageBlocked` (:738-...) write outlet control/block through
  `manage_water_ops`; `controlledDrainageRetention` (:764-777) holds 35-60% of
  drainage back.
- `applyIrrigateCompletion` adds water and charges energy.

Because both sides read/write one soil-water field, over-irrigation and blocked
drainage compound (more water in, less out) instead of cancelling. The exact mm
interaction is a runtime quantity and is not re-probed.

Stage verdict: **fully functional** (shared-state, source-verified).

## Stage 10 - Observation and alerts

| Surface | Discloses | file:line | Evidence |
|---|---|---|---|
| `get_water_status` | rights, remaining litres, per-source drought cut/capacity, recommended source, per-field burst/burstUntilDay/repairDeadline, winterisation | `src/farmbench/tools/registry/water.ts:150-300` | source-verified |
| `get_winterisation_status` | deadline 280, daysUntil, overdue, burstActive, burstUntilDay, next enabling tool | `src/farmbench/tools/registry/infrastructure.ts:566-624` | source-verified |
| `fieldWaterBudgetView` | rights/used/remaining ML, well LPM + drought-adjusted LPM, window advice, winterisation, priority advisory | `water-rights.ts:2118-2194`, caller `observability.ts:637` | source-verified |
| `irrigationWindowAdvice` | weight, peak window, peak stages | `water-rights.ts:877-900` | source-verified |
| `waterOpsAlerts` | unresolved due frost arms, frozen troughs | `water-operations.ts:1066-1106`, projected at `observe-views.ts:4418` | source-verified |
| Winterisation alert | `${field.id} irrigation is not winterised past day 280` | `observe-alerts.ts:1190-1210` | source-verified |
| Winterisation observation | `dueCount`, deadline, burst cost estimate, freeze risk | `observe-views.ts:2330-2353` | source-verified |

**FW-01 (Medium):** both the alert and `dueCount` call `winterisationStatus`
for *every* field without first requiring `hasIrrigationSystem` (unlike
`get_winterisation_status`, `infrastructure.ts:578-590`). In the default
opening state no field carries a water right, so from day 281 every field emits
a high-severity "burst pipes will be billed; call winterise_irrigation" alert
that the tool then rejects with `NO_IRRIGATION_SYSTEM`. Hidden-scarcity is not
the problem here; the readout over-reports a liability that does not exist.

**FW-06 (Low):** an active burst is not an alert. The only notice is
`BURST_PIPE` (`agronomy-field-weather.ts:293-300`) whose text implies it was
repaired and which names no enabling tool. Disclosure exists via
`get_winterisation_status`/`get_water_status`, but not in the alert stream.

Hidden inputs: exact soil moisture behind `sensorIrrigationAdvice` stays hidden
by design (`sensor-irrigation.ts`).

Stage verdict: **partially functional** - the hazard readouts are complete, but
the winterisation alert is a false positive on dryland and the burst has no
alert.
