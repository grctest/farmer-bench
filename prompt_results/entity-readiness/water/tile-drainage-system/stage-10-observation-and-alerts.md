# Stage 10 — Observation and alerts

**Stage verdict: Partially functional (source-verified).** Most water/drainage
state is disclosed; winterisation `dueCount` leaks dryland fields.

## Trace

| Readout | What it discloses | Evidence |
|---|---|---|
| `get_water_status` (order 103, phase `*`) | rights and remaining litres, well capacity, drought-adjusted capacity, per-field window advice, winterisation, burst state/deadline, projected energy cost, source recommendations | `tools/registry/water.ts:118-310` |
| `get_drainage_status` (order 60.01, `*`) | per-field tile installed/blowout/condition, effective mm/day, service factor, outlet state/retention, waterway condition, storm blowout probability, enabling tool | `infrastructure.ts:1039-1148` |
| `get_drainage_risk` (order 1.91, `*`) | WFPS, pond depth, slope, tile state, blowout probability (age-aware base), waterway sediment loss | `observability.ts:2607-2695` |
| `get_field_status` | full persisted `drainage` copy, `fieldWaterBudget`, WFPS, trafficability reason, `tileInstallPreview` | `observability.ts:674-675`, `observe-views.ts:5634-5685` |
| `buildObservation` | per-field `drainageRetention`, `effectiveDrainageMmPerDay`, `tileCapacityMmPerDay`, plus `FieldWaterServiceObservation` (annual limit, used/remaining ML, drought cut, tariff, curtailment, `nextRejectionCode`, enabling tool) | `observe.ts:6110-6125`, `observe.ts:1295-1340` |
| Alerts | `TILE_BLOWOUT` notice + alert with `repair_tile`; WFPS waterlogging alert; winterisation alert gated by `hasIrrigationSystem`; `DRAINAGE_NIGHT`, `DRAINAGE_MAINTENANCE`, `YARD_RUNOFF_TO_DITCH` notices | `observe-alerts.ts:1470-1530`, `agronomy-field-weather.ts:322-340` |
| Winterisation | `winterisationStatus` status + due day; `fieldWaterBudgetView` includes it; burst alerts exist | `water-rights.ts:1062-1113, 2158-2170` |

## Findings

- **F-07 (Low)** — `fieldDecisionProjection` (`observe-views.ts:4230-4244`)
  computes `winterisation.dueCount` by filtering on
  `winterisationStatus(...).overdue` only, without the `hasIrrigationSystem`
  guard used by the alert (`observe-alerts.ts:1512-1524`), so every dryland
  field is counted as due after day 280.
- **F-06 (Low)** — `get_drainage_status.blowoutProbability` omits tile age
  while the nightly roll and `get_drainage_risk` include it.
