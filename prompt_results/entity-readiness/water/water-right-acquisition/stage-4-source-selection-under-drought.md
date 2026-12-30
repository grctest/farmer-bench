# Stage 4 — Source selection under drought

Scope: `selectWaterSource` filter/sort, deterministic drought cuts, visible to the agent.

## Evidence matrix

| Check | Exact source | Evidence | Pass |
|---|---|---|---|
| Well cut `1 − 0.25·severity` | `catalog/water.ts#waterSourceDroughtAvailability` (`well` branch) | source-verified | yes |
| Reclaimed cut `1 − 0.1·severity` | same, `reclaimed` branch | source-verified | yes |
| Surface cutoff `0.35 + (1−reliability)·0.5` | same, fallback: `severity >= cutoff ? 0 : 1 − severity/cutoff` | source-verified | yes |
| Filter on positive availability | `availability > 0` | source-verified | yes |
| Filter on usable volume | `source.annual_limit_ml * availability >= requiredMl` (stronger than raw `annual_limit_ml >= requiredMl`) | source-verified | yes |
| Optional daily-flow filter | `waterSourceDailyCapacityLpm(source, severity) >= requiredDailyLpm` | source-verified | yes |
| Sort: cost, reliability desc, id | `waterSourceCostCents(left, requiredMl) − right… \|\| reliability desc \|\| compareCodeUnits(id)` | source-verified | yes |
| Deterministic for seeded drought | `droughtSeverityForState` reads active `drought` event + `eventSeverityMagnitude`; no RNG in the cut | source-verified | yes |
| Visible through status | `get_water_status` `data.sources[]` (availabilityFactor, capacityLpm, costCentsPerMl, recommended), `recommendedSourceId`, `recommendationBlocked` | source-verified | yes |
| Cut applied at purchase | `buy_water_right` refuses `deliverableCapacityLpm <= 0` with `SOURCE_UNAVAILABLE_DROUGHT` | source-verified | yes |
| Cut applied at feasibility/settlement | `wellCapacityMm(..., right.sourceType)` → `droughtAvailabilityForSource` | source-verified | yes |
| `remainingLitres` reflects cut | `get_water_status` `rights[].remainingLitres` and `waterBudget.remainingLitres` do **not** apply the cut | source-verified | no (WRA-03 residual) |

## Full trace

- **Exposed:** `selectWaterSource` is a pure catalog helper (no tool of its own). It runs
  inside `get_water_status` (order 103) and inside `observe-alerts.ts#fieldDecisionProjection`
  (`waterBudget.sources` / `waterService`). `buy_water_right` takes an explicit catalog
  `sourceId` (no auto-selection), so the agent is expected to consult
  `recommendedSourceId` first.
- **Reachable:** `get_water_status` is phase `*` and prerequisite-free; drought severity
  comes from persisted `events` so no caller input is required.
- **Executed:** `waterSourceCostCents` = `round(volumeMl * energy_kwh_per_ml * energy_cost_cents_per_kwh)`.
  With the two shipped sources (`domestic_well` 12¢/kWh, `river_surface_right` 11¢/kWh)
  cost ordering is deterministic and density-free (cost per ML is constant per source).
- **Effective:** the drought cut reaches delivery through `wellCapacityMm`
  (`droughtAvailabilityForSource` → `catalogWaterSourceForType(sourceType)` →
  `waterSourceDroughtAvailability`). At severity ≥ 0.475 the shipped 75%-reliable surface
  right has availability 0 and both the feasibility gate and settlement clamp to 0 mm.
  The well cut is 1 − 0.25·severity in both places.
- **Observable/recoverable:** `get_water_status.sources[]` exposes
  `availabilityFactor`, `capacityLpm`, `reliableFlowLpm`, `costCentsPerMl`,
  `settledCostCentsPerMl`, `pumpEfficiency`, and `droughtSeverity`; per-field
  `waterService` exposes `droughtSeverity` and `flowPerHour`.
- **Settled/durable:** `droughtSeverityForState` is recomputed from persisted events each
  call; no drought state is cached on the right (only the transient cut), so the cut
  tracks the event deterministically across ticks.
- **Repeatable/economical:** source choice is deterministic and tie-broken by id.

## Deficiency

- WRA-03 (Medium, partially closed): the physical cut *is* applied at feasibility and
  settlement, but the read-outs that quote *available volume* (`rights[].remainingLitres`,
  `waterBudget.remainingLitres`) ignore the cut, and the resulting refusal is
  `WELL_CAPACITY_EXCEEDED` with `enablingTool: irrigate_field` and remedies
  `reduce_mm/split_across_days` — not a drought-specific code pointing at waiting or
  switching sources. A surface-right holder under drought therefore sees volume they
  cannot deliver and an unhelpful next tool.

## Outcome

Filter/sort and all three drought curves are deterministic and live. Source-verified;
runtime not re-probed.
