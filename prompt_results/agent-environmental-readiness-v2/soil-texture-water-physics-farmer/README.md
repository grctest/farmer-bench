# Prompt: The soil-texture water physics farmer

Audit report for `prompts/environmental-prompts/07-soil-texture-water-physics-farmer.md` under one narrow lens: inherent soil texture sets field capacity, wilting point, infiltration and hydraulic conductivity, and that changes water stress, trafficability, irrigation need and drought risk.

Re-derived on 2026-12-28 against the current tree (`realism_v1`) with fixed seed `1` over the public tool surface. No live model provider was invoked.

## Verdict

**Implemented and agent-ready — the soil-texture water-physics loop is live end to end across the public tool surface.**

The 2026-12-28 audit's findings (F1–F9) have been implemented against the current tree and verified with targeted tests (see [findings-and-fixes.md](findings-and-fixes.md#implementation-status) and [verification.md](verification.md#implementation-verification-2026-12-30)).

- Live and working: texture-derived field capacity, wilting point, conductivity and infiltration capacity are seeded per field (`createSoil`), surfaced on the observation payload and field-scoped reads (`get_field_status`, `get_soil_report` / `get_soil_status`), and drive a real per-tick water balance, trafficability gate, water-stress / ET-deficit yield channel, and soil-class yield ceiling. Irrigation work orders are reachable, gated by water rights and well capacity, and settle both soil water and electricity cost.
- F1: texture-limited infiltration-excess runoff is now reachable — a 50 mm day runs off clay and not sand at the production `hours: 6` quarter-event flux.
- F2: `get_soil_report` accepts `fieldId` / `field_id` (plus the standard read args) through `schemaWithExtraArgs`.
- F3: every texture's field capacity, wilting point, conductivity and infiltration capacity has a provisional evidence row, and the observation emits per-property `soilEvidence`.
- F4: the `soil-texture-water-physics-farmer` counterfactual lens now varies texture (loam vs clay) and its capacity/wilting metrics.
- F5: all six textures have distinct field-capacity/wilting profiles and parcels carry explicit textures, decoupling texture from soil-class ceiling.
- F6–F9: texture-dependent gravity drainage, live organic-matter water retention, Ky-governed ET-deficit yield, and derived soil-water properties plus evidence on `get_field_status`.
- Economic result: established at engine level for seed 1 (a drought-regime year: 201.7 mm precipitation, 2,026.8 mm ET0). Rainfed, every texture reaches the wilting point and the mean season water-quality factor is 0. With 25 mm demand irrigation, texture still separates mean season water quality. A full 365-day dispatcher harvest was not executed (see [verification.md](verification.md)).

## Evidence summary

| Check | Result (post-implementation, 2026-12-30) |
|---|---|
| Prompt source anchors | 10 checked, 0 missing |
| Cited source files | 10 checked, all present |
| `lat.md` docs cited | 6 checked, 0 unresolved |
| Live tool-surface probe | `get_field_status`, `get_soil_report {fieldId}`, `get_soil_status`, `get_drainage_risk`, `get_observation` OK |
| Textures × derived properties evidence | 6 textures × 4 properties all resolve `provisional` |
| Infiltration runoff | 50 mm day runs off clay, 0 on sand at production `hours: 6` |
| Counterfactual lens | varies `soil.texture` (loam vs clay) + FC/WP |
| Targeted tests | `soil-texture-water-physics-farmer.test.ts` 10/10 pass |

## Report contents

- [verification.md](verification.md) — static anchors, probe commands and observed results
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and exact symbol-level fixes
- [01-texture-orientation.md](01-texture-orientation.md) — stage 1: does the agent see texture and derived water properties?
- [02-rain-infiltration.md](02-rain-infiltration.md) — stage 2: rain infiltration and runoff by texture
- [03-water-holding-stress.md](03-water-holding-stress.md) — stage 3: available water between field capacity and wilting point
- [04-trafficability-irrigation.md](04-trafficability-irrigation.md) — stage 4: texture-driven work windows and irrigation
- [05-yield-profit.md](05-yield-profit.md) — stage 5: does texture-driven water physics change yield and profit?

## Method

- Evidence classes used: `source-verified` for every code claim; `runtime-probed` for the tool-surface reads, the 13-day live dispatcher trace, the infiltration/runoff sweep and the 365-day engine-level water-balance projection.
- Every cited `src/...ts#symbol` was checked for file presence, symbol presence, export status and identifier occurrences across `src/`.
- The full 365-day dispatcher loop was not run: on this host a phase tick costs ~0.55 s even with validation disabled (~13 min for 1,095 ticks), so the season-scale claim is an engine-level projection on the same seeded weather, not a scored session.

