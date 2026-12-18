# Stage 1 - Orientation

## What works (source-verified)

- `get_field_status` (`src/farmbench/tools/registry/observability.ts#getFieldStatus`,
  lines 655-676) publishes soil class/texture/moisture, `erosionLossKgHa`,
  `soilLostKgHa`, `seasonPrecipMm`, drainage state, `waterwayConditionPct` and
  `tillageSystem` (line 976) per field. Residue itself is only in the field
  observation (`src/farmbench/engine/observe.ts:1114`).
- Two dedicated reads now exist and are registered in
  `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`
  (lines 2916-2917), both phase `*`:
  - `get_erosion_status` (lines 2519-2563) returns the persisted annual loss,
    stand season loss, slope, cover fraction, runoff P/K and waterway condition.
  - `get_drainage_risk` (lines 2449-2517) returns WFPS, ponding, tile/blowout
    state, effective drainage, waterway condition, blowout probability and
    waterway sediment loss.
- The field observation (`src/farmbench/engine/observe-views.ts`, lines
  3569-3639) publishes `soilLostKgHa`/`standSoilLostKgHa`/
  `fieldErosionLossKgHa`, `runoffPKgHa`/`runoffKKgHa`, WFPS, ponding, tile and
  waterway condition, and `seasonPrecipMm` with the Ames anchor gap. The types
  are on `src/farmbench/engine/observe.ts#FieldObservation` (lines 1158-1164,
  1219-1229).
- The erosion alert (`src/farmbench/engine/observe-alerts.ts`, lines
  1250-1261) fires with `enablingTool: get_erosion_status` and reaches the
  observation tail through `#environmentalReadinessAlerts` (called at
  observe-views.ts line 5089).
- Slope and cover are state-derived helpers: `src/farmbench/engine/soil.ts#slopePctForField`
  (lines 1373-1381) maps soil class C/B/other to 6/3/1%;
  `#coverFractionForField` (lines 1383-1391) uses stand presence (0.1 bare /
  0.6 cropped) plus residue/20,000 capped at 0.2.
- Drainage assets and `waterwayFraction`/`waterwayCondition` are readable
  through `get_drainage_status`
  (`src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`,
  lines 954-1040).

## Gaps for an agent

- Slope is still a three-value soil-class proxy even though
  `FieldState.slopePct` exists (`src/farmbench/engine/state/field-state.ts`, line
  370) and per-zone `slopePct` is persisted by `define_management_zones`
  (`src/farmbench/tools/registry/advanced-systems.ts`, line 2684); neither value
  reaches `slopePctForField` (Medium - see M2 in findings).
- The observation's runoff read re-derives slope and cover inline and calls
  `phosphorusPotassiumRunoffKgHa` directly instead of `runoffForField`
  (observe-views.ts lines 3585-3605), so it reports runoff for fields the
  settlement path exempts (Medium - see M4).
- `get_field_status` itself carries no slope/cover/annual-rate projection, and
  the two new observe tools are absent from `lat.md/tool-catalog.md`, so an
  agent grounding itself in the published docs will not discover them (Low -
  see L6).

## Verdict

**Exposed and functional, materially better than the previous audit**: there is
now a dedicated erosion card, a drainage-risk card and an erosion alert. The
exposure is still not decision-grade because slope is a proxy and the read
paths disagree on which fields are eroding.
