# Stage 4 — Source selection under drought

## Scope

`selectWaterSource` filtering/sort, the three drought curves, determinism for a
seeded drought, and agent visibility via `get_water_status`.

## Trace

- **Selection:** `selectWaterSource` (`catalog/water.ts`) filters to sources with
  `waterSourceDroughtAvailability(source, severity) > 0`, `annual_limit_ml *
  availability >= requiredMl` (a stricter form of `annual_limit_ml >= requiredMl`),
  and optionally `waterSourceDailyCapacityLpm(source, severity) >=
  requiredDailyLpm`. It then sorts by `waterSourceCostCents(source, requiredMl)`
  ascending, `reliability_pct` descending, then `compareCodeUnits(id)` — fully
  deterministic for a given input.
- **Curves** (`catalog/water.ts#waterSourceDroughtAvailability`):
  - well: `1 − 0.25·severity`;
  - reclaimed: `1 − 0.1·severity`;
  - surface: cutoff `0.35 + (1 − reliability)·0.5`; `severity >= cutoff → 0`,
    else `1 − severity/cutoff`.
  - `severity` is clamped to `[0,1]`, throws outside that range.
- **Drought authority:** `droughtSeverityForState` (`water-rights.ts:393`) reads
  the active `drought` event's severity band (0 when no event is active), so the
  cut is derived from persisted seeded state, not a caller.
- **Visibility:** `get_water_status` returns
  `droughtOutletAdvisory`, `recommendedSourceId`, `requiredMl` (or
  `recommendationBlocked` with `enablingTool: 'buy_water_right'`),
  `sources[]` with `droughtSeverity`, `availabilityFactor`, `reliableFlowLpm`,
  `capacityLpm`, `costCentsPerMl`, `settledCostCentsPerMl`, `recommended`.
  Per-field `wellCapacityMmAtAcres` applies the same severity.
- **Buy path:** `buy_water_right` rejects `SOURCE_UNAVAILABLE_DROUGHT` when
  `waterSourceDailyCapacityLpm(source, severity) <= 0` (see stage 2).
- **Catalog coverage (FW05-06):** the shipped
  `catalog/data/water/water.json` has only `domestic_well` (well) and
  `river_surface_right` (surface) — no `reclaimed` row. The reclaimed curve is
  implemented but unreachable from the shipped catalog.

## Evidence matrix

| Gate | Evidence | Result |
|---|---|---|
| Exposed | `get_water_status` (phase `*`) publishes the selection + source rows | pass |
| Reachable | selection runs whenever a catalog is bound | pass |
| Executed | filter + deterministic sort; no caller-controlled severity | pass |
| Effective | `droughtSeverityForState` feeds feasibility and `wellCapacityMm` | pass |
| Observable | `get_water_status` exposes availability/cut/cost/flow | pass |
| Determinism | total order (cost, reliability, code-unit id) | pass |
| Catalog coverage | no `reclaimed` SKU shipped | Low finding (FW05-06) |

## Status

Evidence class: `source-verified`. Outcome: functional; reclaimed curve unreachable in shipped data.

