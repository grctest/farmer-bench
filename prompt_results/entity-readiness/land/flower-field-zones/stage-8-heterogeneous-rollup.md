# Stage 8 — Heterogeneous-field rollup and observation

**Verdict: Partially functional** (source-verified). Finding **FFZ-04 (Medium)** — primary observation reads omit per-zone cut counter, bunch yield and grade, and `get_zone_detail` reports the field stage rather than the zone stand stage.

## Gates

| Gate | Result |
|---|---|
| Exposed | `get_observation`, `get_zone_detail`, `get_management_zones`, `get_field_status` exposed in phase `'*'`. |
| Reachable | Zone reads accept `fieldId`/`zoneId` and page at 25 rows; unknown ids return `UNKNOWN_ID`/zone-not-found. |
| Executed | `buildObservation` projects a per-zone block; `describeFieldZones` supplies raw zones with `cropStand`. |
| Effective | Per-zone stage/GDD/soil water/status are visible; heterogeneity is preserved in `zones[]`, but cut/grade/bunch yield are not (FFZ-04). |
| Observable/recoverable | `standStage`, `gddAccrued`, `gddTarget`, `status`, `soilWaterMm`; lagging/failed zones are not hidden. |
| Settled/durable | Observation is read-only, derived from persisted state. |
| Repeatable | Deterministic projections. |

## Evidence matrix

| Claim | Exact symbol | Class |
|---|---|---|
| Heterogeneity detection | `crop-zones.ts#fieldRollupCropId` (1540), `#isHeterogeneousField` (1556) | source-verified |
| Seam description | `field-zones.ts#describeManagementZoneSeam`, `#describeFieldZones` (528–565) — keeps raw zone objects incl. `cropStand` via `ZoneState.cropStand` | source-verified |
| Scalar rollup averages | `field-zones.ts#rollupZoneScalars` (254–296): acres-weighted means for weed/pest/disease/progress; spread not published | source-verified |
| Observation block omits cut/grade | `observe.ts#buildObservation` lines 4418–4438: id, acres, soilWaterMm, standStage, gddAccrued, gddTarget, status only | source-verified |
| Zone detail uses field stage | `tools/registry/observability.ts#getZoneDetail` line 1344: `stage: field.cropStand?.stage ?? null`; no `flowerCutting` | source-verified |
| Management-zone tool drops stand | `tools/registry/advanced-systems.ts#managementZonesTool` lines 2832–2850: acres/share/yield/soil/cropId/prescriptions only | source-verified |
| Field-level flower cut readout exists | `observability.ts:723–733` publishes `flowerCutting.cutsThisYear` for `field.cropStand` only | source-verified |

## Complete trace

- **Public tool/action + schema:** `get_observation` (order 0), `get_field_status` (1.5), `get_zone_detail` (1.6), `get_management_zones` (115); all read-only phase `'*'`.
- **Registration/availability:** observe + management_zones domain groups; no enterprise prerequisite.
- **Handler:** `buildObservation` maps fields and attaches `zones[]`; `getZoneDetail` looks up zone by id and pages cells; `get_management_zones` flattens described zones.
- **Engine mutation:** none (read-only projections).
- **Scheduler/Night:** alerts/deadlines and opportunities from `observe-alerts.ts` reference enabling tools; flower expiry notices keyed by lot id.
- **Persisted state/invariants:** source fields/zones/inventory read directly.
- **Observation/alert:** the per-zone block is the agent's primary window; its incompleteness is FFZ-04.
- **Ledger/NAV:** `zoneGrowingLines`/`computeNav` reconcile growing-crop value by zone (stage 11).
- **Exact source symbols:** `observe.ts#buildObservation`, `field-zones.ts#describeFieldZones/#rollupZoneScalars/#fieldZonesYieldFactor`, `crop-zones.ts#isHeterogeneousField/#fieldRollupCropId`, `observability.ts#getZoneDetail`, `advanced-systems.ts#managementZonesTool`.
- **Evidence class:** source-verified.
