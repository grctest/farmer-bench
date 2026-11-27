# Findings and fixes — soil-texture water physics farmer (v2)

Original source audit; read-only probe from a temp copy confirmed rain/WFPS bounds. No live model provider used.

## Severity summary

| ID | Severity | Title | Stages |
|---|---|---|---|
| S-01 | **Critical** | Texture-limited infiltration and hydraulic conductivity are dead code; live flux uses flat 50 mm cap with `precipMm / 4` | 2,4,5 |
| S-02 | High | Rain/runoff are zero on seed 1, so texture cannot change infiltration or excess runoff | 2,4 |
| S-03 | Medium-High | Derived water properties (FC/WP/Ksat/infiltration) not exposed by any tool | 1,4 |
| S-04 | Medium-High | Wet trafficability gate unreachable; texture does not change work windows | 4 |
| S-05 | High | Seed 1 unprofitable; no texture/water counterfactual in scoring | 5 |
| S-06 | Medium | `soilClassYieldMultiplier` applied at settlement but class ≠ texture; not surfaced as a texture decision | 5 |

---

### S-01 — Critical — Texture-limited infiltration has no production caller

- **Evidence:** `infiltrationCapacityMm` / `hydraulicConductivityMmPerHour` (`src/farmbench/engine/soil.ts:273-297`) have zero callers outside their definitions. `updateSoilWithFlux` uses them only when `update.hours` is defined, otherwise `Math.min(precipMm, 50)` (`:448-456`). The only live caller passes no `hours` (`src/farmbench/engine/agronomy-field-weather.ts:203-211`), as does the spatial path (`src/farmbench/engine/spatial-nutrients-spray-health.ts:451`).
- **Why it blocks:** "rain enters at texture-limited capacity and the excess runs off" is false; the persona's whole discriminating edge is missing.
- **Fix:** pass an event duration `hours` into the flux at `agronomy-field-weather.ts:203-211` and stop quartering a daily total there; add a seeded sand-vs-clay infiltration/runoff assertion and expose `waterFlux.infiltrationMm`/`runoffMm`.

### S-02 — High — No runoff on seed 1

- **Evidence:** probe (seed 1, 365 days, loam): max daily rain 16.1 mm → ≤4.1 mm/phase after `/4`; flat 50 mm cap never binds → `runoffMm = 0` every phase (`agronomy-field-weather.ts:204`; `soil.ts:448-456`).
- **Why it blocks:** even if texture curves were called, no event exceeds capacity, so texture would still not change infiltration outcomes.
- **Fix:** use full daily/event rain for infiltration, and calibrate wet-day magnitudes so some fixed-seed events exceed clay/silt capacity.

### S-03 — Medium-High — Derived water properties are not observable

- **Evidence:** `get_field_status` exposes `soil.texture`, `soilWaterMm`, WFPS and `trafficabilityReason` but not `fieldCapacityMm`/`wiltingPointMm`/infiltration/Ksat (`src/farmbench/tools/registry/observability.ts:250-268`); `FieldObservation` likewise (`src/farmbench/engine/observe.ts:124-192`, `observe-views.ts:1173-1183`).
- **Why it blocks:** the agent must memorize an external table; it cannot reason about water holding from the tool surface.
- **Fix:** add a `waterProperties` block computed from `src/farmbench/engine/soil.ts:263-297` to both read paths.

### S-04 — Medium-High — Wet trafficability never binds

- **Evidence:** `isTrafficable` wet gate is PAW ≥ 0.95 (`src/farmbench/engine/soil.ts:400-418,575-583`); probe max waterMm 139, FC 200, WP 80 → PAW ≤ 0.49. `lat.md/weather.md#Work windows` confirms wet days are rarely reached.
- **Why it blocks:** texture cannot change work windows in the shipped seeds.
- **Fix:** base the wet gate on WFPS/pond depth with a reachable threshold once infiltration is live; add a seeded wet-window block test.

### S-05 — High — Profitability and counterfactual gap

- **Evidence:** `docs/reference/scripted-year-baseline.json` seed 1 `profitCents: −470,673`, `profitable: false`; `ENVIRONMENTAL_LENSES` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:6-13`) has no texture/water lens.
- **Why it blocks:** no profitable example seed and no score-level proof that texture-aware management pays.
- **Fix:** publish a profitable texture-lens baseline and add a sand-vs-clay NAV counterfactual band.

### S-06 — Medium — Class ceiling is wired but not a texture decision

- **Evidence:** `soilClassYieldMultiplier` is applied via `yieldPotential` (`src/farmbench/engine/crop-completion.ts:485,577`; `src/farmbench/engine/yield.ts:17-24`) and class is observable (`observability.ts:273`), but texture-water physics (the prompt's focus) is separate and not exposed as a decision lever.
- **Why it blocks:** the agent sees a class label but no texture-driven yield consequence it can manage.
- **Fix:** surface both the class ceiling multiplier and the texture water factors in `get_field_status`, with a short advisory naming the enabling irrigation/planting tools.

## Resolved since the prior audit (verified, not reported as gaps)
- Texture-derived FC/WP/saturation are seeded by `createSoil` and used by `waterStress` in the live tick (`src/farmbench/engine/soil.ts:189-215,565-572`; `src/farmbench/engine/agronomy.ts:1141`) — previously flagged as disconnected.
- Stage-weighted Ky ET overlay is live (`agronomy.ts:108-133,1138-1149`; `src/farmbench/engine/yield.ts:167-254`).
- Soil class and stone/N/P/K are priced into NAV (`src/farmbench/engine/scoring.ts:270-368`).
- `soilTrafficabilityReason` is called and threshold-unified (`src/farmbench/engine/soil.ts:400-418`).

## Recommended fix order
1. S-01 + S-02 (make texture-limited infiltration live and rain reach capacity).
2. S-03 (expose derived properties) + S-04 (reachable work-window gate).
3. S-05 (profitable seed + counterfactual) and S-06 (surface class/texture levers).
