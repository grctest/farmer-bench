# Stage 1 — Drainage and trafficability orientation

**Question:** does the agent see tile capacity, pond depth, and field access? **Verdict: mostly works (perception only); pond/trafficability signal is inert in practice.**

## Design intent
`lat.md/land-water.md#Drainage` publishes tile drainage, wet spots, waterways and blowouts as a real field asset affecting trafficability and yield. `lat.md/weather.md#Work windows` says trafficability has a frozen gate and a ~95% field-capacity wet threshold, but notes the wet threshold is rarely reached in shipped seeds. `lat.md/tool-catalog.md#Observation and memory` and `lat.md/tool-domains.md#Schema fallbacks` require observation tools and closed fallback schemas.

## What works (exposed, reachable, functional)
- `install_tile` is registered (`src/farmbench/tools/registry/field-work.ts`, order 23) with expressible args `fieldId`, `spacingM`, `depthM`, `drainageCoefficientMmPerDay`, `wetSpotFraction`, `waterwayFraction`, `tileCondition`, `waterwayCondition` (`src/farmbench/tools/input-schema-fallbacks.json#install_tile`). Handler charges `tileInstallationCostCents`, posts a balanced ledger entry and stores `drainage` on the field (`:911-971`).
- `FieldObservation` carries `tileInstalled`, `tileBlowout`, `effectiveDrainageMmPerDay`, `waterwayConditionPct`, `waterFilledPoreSpace`, `pondDepthMm`, `trafficabilityReason`, `rainMmLast24h/48h` (`src/farmbench/engine/observe.ts:124-192`); populated in `src/farmbench/engine/observe-views.ts:1173-1221` and `get_field_status` (`src/farmbench/tools/registry/observability.ts:250-315`).
- `get_drainage_risk` returns WFPS, pond proxy, tile condition/blowout, effective drainage, blowout probability, sediment loss, trafficability reason and an `enablingTool` (`install_tile` or `repair_tile`) (`src/farmbench/tools/registry/observability.ts:1057-1124`).
- `soilTrafficabilityReason` is now called and shares the exact 0.95 PAW threshold with `isTrafficable` (`src/farmbench/engine/soil.ts:400-418,575-583`).

## What is broken for an AI agent
- **Pond depth is a proxy, not real ponding.** Both observation paths compute `pondDepthMm = max(0, WFPS − 0.85) × saturationMm × const` (`observe-views.ts:1177-1182`, `observability.ts:1100-1101`). The real `pondDepthMmForField` helper (`src/farmbench/engine/tile-drainage.ts:175-186`) has zero production callers. A read-only probe of seed 1 weather gave max WFPS 0.348 → `pondDepthMm` is always 0; the agent is told there is never standing water even during the wettest spell.
- **Wet trafficability never occurs.** Read-only probe: max `waterMm` 139 mm for a loam (field capacity 200 mm, wilting 80 mm) → PAW fraction ≤ 0.49, far below the 0.95 gate. Non-trafficable days in shipped seeds are freeze-driven, so `tileReopensField` can never actually reopen a rain-blocked field (it also refuses frozen soil, `src/farmbench/engine/tile-drainage.ts:296-297`).
- `effectiveDrainageMmPerDay` is shown but the agent cannot tell that it currently has no effect on soil water (see stage 3).

## How to fix
1. Call `pondDepthMmForField`/`drainageNightEffects` (`src/farmbench/engine/tile-drainage.ts:175-186,607-641`) in the night soil pass and persist `field.pondDepthMm`; read it (not the WFPS proxy) in `buildObservation`/`get_field_status`/`get_drainage_risk`.
2. Feed real surface-water accumulation into `preDrainWaterFilledPoreSpace`/`isTrafficable` so a multi-day rain can cross the wet gate; keep the freeze gate. Add a seed-1 assertion that a forced 5-day heavy-rain window raises `pondDepthMm > 0` and sets `trafficabilityReason: 'saturated'`.
3. Surface a `drainageEffectMm` read-out that shows whether tile actually changed soil water, so the agent can judge whether its capital spend worked.
