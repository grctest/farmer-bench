# Stage 1 — Orientation

**Verdict: EXPOSED, REACHABLE, FUNCTIONAL.**

- `get_field_status` (`src/farmbench/tools/registry/observability.ts:435-`) returns per-field rows built from `buildObservation`'s field view (`src/farmbench/engine/observe-views.ts:1630-1900`). Erosion/runoff-relevant fields are present: `tillageSystem` (`:1647-1649`), `residueKgHa` (`:1662-1664`), `compaction` (`:1650-1652`), `soilClass` (`:1691`), `soilLostKgHa` (`:1794-1797`), `runoffPKgHa`/`runoffKKgHa` (`:1798-1809`), `waterwayConditionPct` (`:1822-1824`), plus raw `erosionLossKgHa` and `soilLostKgHa` in the observability tool rows (`observability.ts:600-601`).
- Slope is **derived, not stored**: `src/farmbench/engine/agronomy-field-weather.ts:120-124` maps soil class letters to 6% (C), 3% (B), 1% (otherwise). An agent can infer it from `soilClass`.
- Drainage/waterway exposure is visible via `tileInstalled`, `tileConditionPct`, `effectiveDrainageMmPerDay`, `waterwayConditionPct` (`observe-views.ts:1811-1824`).
- Community standing is readable through community tools/observation; the runoff complaint seam is described in `lat.md/community-welfare.md#Community standing`.

**Caveat (source-verified):** the runoff row `runoffPKgHa/runoffKKgHa` is computed with `slopePct: 0` and a crude `coverPct` (`observe-views.ts:1802-1804`), so it understates what settlement actually charges on sloping fields. See [stage 3](stage-3-rain-driven-erosion-and-nutrient-runoff.md).

Design intent: `lat.md/crops.md#Soil`; `lat.md/land-water.md#Drainage`.
