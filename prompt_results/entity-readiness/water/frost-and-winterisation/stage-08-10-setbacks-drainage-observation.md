# Stages 8-10: setbacks, drainage interaction, observation & alerts

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime
not re-probed.

## Stage 8 - Setbacks and environmental gates

`fieldWaterSetbackCheck` (water-rights.ts:1363) implements the documented thresholds:
well < 30 m & > 15 mm; water < 10 m & > 20 mm; house < 15 m & > 25 mm; `efficacyFactor`
0.7 on any breach, else 1.

Consumers (source-verified):
- `field-work-irrigation-gates.ts:85` and `:103` - the shared order-time gate
  (`assertIrrigationOrderGates`) used by `irrigate_field`, `schedule_irrigation`,
  `schedule_fertigation`.
- `water-rights.ts:1735` - inside settlement (`applyIrrigateCompletion`).
- `withFieldSetbacks` (water-rights.ts:1425) is used by `buy_water_right` status
  (registry/water.ts:608).
- `waterSetupGate`/`waterSetbackGate` (community.ts:704) via `community.ts:1863`.

So the setback check is consumed both at order time and settlement, not just a reader.

`fieldWaterBudgetView` (water-rights.ts:2026): the prompt/brief said it may have no
production caller. **This is stale:** it is called at
`tools/registry/observability.ts:597` inside the `get_field_status` tool
(name declared at observability.ts:460). It is a read-only advisory view (no writes),
which is correct - see note in findings.

## Stage 9 - Drainage interaction

Both irrigation and drainage mutate the same `field.soil.waterMm`:
- `tileDrainageForSoilWater` / `effectiveDrainageCoefficientMmPerDay` (blowout x0.15,
  blocked outlet x0.25) lower soil water at Night via `drainageNightEffects`
  (automation.ts:305).
- `applyIrrigateCompletion` raises soil water and posts energy.
- `setDrainageOutlet` (water-operations.ts:637) / `setDrainageBlocked` write outlet
  control; `controlledDrainageRetention` (water-operations.ts:703) holds back drainage.

Because both sides read/write the unified soil-water field, over-irrigation and blocked
drainage compound (more water in, less out) rather than cancel. Verified as a shared-state
interaction from source; exact mm interaction not re-probed.

## Stage 10 - Observation and alerts

- `get_water_status` (registry/water.ts) publishes rights, drought cut and capacity.
- `get_winterisation_status` (infrastructure.ts:539) publishes deadline, days until,
  overdue, burst active/until and next enabling tool.
- `get_field_status` carries `fieldWaterBudget` (registry/observability.ts:597) with
  rights/used/remaining/well capacity, window advice, winterisation status and priority
  advisory (water-rights.ts:1971-2086).
- `irrigationWindowAdvice` (water-rights.ts:863).
- `waterOpsAlerts` (water-operations.ts:1005) surfaces frost-arm results.
- Burst `BURST_PIPE` notice (agronomy-field-weather.ts:293-300).
- `observe-alerts.ts:1162` and `observe-views.ts:1911-1925` publish winterisation
  deadline and burst cost estimate.

Hidden scarcity is limited: remaining megalitres, drought cut, due day and next tool are
all disclosed. The one hidden input is exact soil moisture to the sensor advice by
design (sensor-irrigation.ts).

## Stage verdicts
- Stage 8: fully functional.
- Stage 9: fully functional (shared-state; interaction magnitude not re-probed).
- Stage 10: fully functional.
