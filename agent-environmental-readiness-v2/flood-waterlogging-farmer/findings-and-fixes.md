# Findings and fixes — flood waterlogging farmer (v2)

Severity-ranked from original source reading. Evidence uses current `src/` lines; no live model provider used. Read-only probes were run from a temp copy to confirm WFPS/event reachability.

## Severity summary

| ID | Severity | Title | Stages |
|---|---|---|---|
| F-01 | **Critical** | Flood events unreachable on seeds 1–3; `flood_response` driver's shock multiplier silently discarded | 2,4,5,6 |
| F-02 | **Critical** | Tile drainage water-removal helper is dead code; live flux never receives `tileDrainageMm` | 1,3,5 |
| F-03 | **High** | Rain/WFPS thresholds unreachable: no ponding, no wet trafficability, no waterlogging relief, no drown-by-rain | 1,2,3,5 |
| F-04 | **High** | No profitable fixed seed 1 and no drainage NAV bucket / flood counterfactual | 6 |
| F-05 | Medium-High | Pond depth is a WFPS proxy (always 0); real `pondDepthMmForField` uncalled | 1,2 |
| F-06 | Medium-High | `EVENT_MAGNITUDES.flood` and `incidentContainmentRate` not applied to settlement/scoring | 4,6 |
| F-07 | Medium | `pump` playbook action has no physical effect; crop flood factors are flat | 4 |
| F-08 | Medium | No fixed-seed driver that actually exercises install → respond → replant through tools | 6 |

---

### F-01 — Critical — Flood events are unreachable and the flood driver cannot raise incidence

- **Evidence:** event trigger `src/farmbench/engine/events.ts:246-286` with catalog `flood.annual_probability: 0.05` (`src/farmbench/catalog/data/events/events.json:50-57`). Read-only RNG probe: 0 flood triggers for seeds 1, 2, 3 (and 0 for seed 1 at 5× probability) across 1,460 ticks. `src/farmbench/runner/lifecycle-drivers.ts:708-712` sets `runConfig.shockFrequencyMultiplier: 2`, but `src/farmbench/engine/run-config.ts:327-340` only honors stored values `<= 1` and falls back to `FALLBACK_SHOCK_MULTIPLIER.standard = 1` (`:178-183`); probe: stored 2 → 1. Scenario `flood-response-year` (`src/farmbench/runner/scenario-library.ts:201-206`) therefore never opens an incident.
- **Why it blocks:** no flood event → no auto-opened incident → no playbook, no asset damage, no drown, no replant. The persona's entire loop is dormant in a normal year.
- **Fix:** accept any finite non-negative multiplier in `shockFrequencyMultiplierFor` (clamp to a published cap) or set `difficulty:'stress'`/force a deterministic campaign in the driver; add a gate test that `flood-response-year` yields ≥1 flood event and one open flood incident in `get_incident_status`.

### F-02 — Critical — Tile drainage does not remove water in the live path

- **Evidence:** `dailyTileDrainageMm` (`src/farmbench/engine/tile-drainage.ts:136-145`) and `tileDrainageForSoilWater` (`:153-168`) have zero production callers. `updateSoilWithFlux` supports `update.tileDrainageMm` (`src/farmbench/engine/soil.ts:466-479`) but the sole live caller never passes it (`src/farmbench/engine/agronomy-field-weather.ts:203-211`), so `tileDrainage = 0`. `drainedWaterloggingFactor` (`agronomy.ts:977-978`) and `tileReopensField` (`agronomy.ts:721-731`) are wired but both depend on WFPS/wet thresholds that are unreachable (F-03).
- **Why it blocks:** installing tile changes only a ledger debit and two inert booleans; it never lowers `soil.waterMm`, WFPS, denitrification or irrigation need — "drainage removes water" is false.
- **Fix:** in `settleFieldWeatherAndSoil`, pass `tileDrainageMm: tileDrainageForSoilWater({ field: field.drainage ?? neutral, waterMm, fieldCapacityMm, drainageRetentionFactor })` into `updateSoilWithFlux`. Add a seeded counterfactual asserting tiled fields have lower `waterMm`/WFPS and higher `physicalQuality` than undrained controls after the same rain.

### F-03 — High — Hydraulic/ponding/drown thresholds are unreachable with shipped weather

- **Evidence:** read-only probe (seed 1, 365 days, loam): max daily rain 16.1 mm, max 48 h 16.4 mm, max `waterMm` 139.1, max WFPS 0.348. Live flux divides daily rain by four phases and caps infiltration at a flat 50 mm (`src/farmbench/engine/agronomy-field-weather.ts:204`; `src/farmbench/engine/soil.ts:448-456`). Waterlogging stress and the drown gate use 0.85 and 0.99 WFPS (`src/farmbench/engine/yield.ts:131-140`; `src/farmbench/engine/agronomy.ts:1067`). Trafficability wet gate is 0.95 PAW (`src/farmbench/engine/soil.ts:400-418,575-583`); `lat.md/weather.md#Work windows` itself notes wet days are rarely reached.
- **Why it blocks:** no surface ponding, no work block from rain, no waterlogging yield drag, no drown-by-rain — the whole physical narrative cannot be demonstrated.
- **Fix:** pass event `hours` so `infiltrationCapacityMm` binds; use a real 48 h accumulator to generate runoff/ponding; lower/calibrate thresholds to values reachable by the shipped rain distribution and add fixed-seed assertions for a multi-day wet window.

### F-04 — High — No profitable seed-1 year; drainage not in NAV; no flood counterfactual

- **Evidence:** `docs/reference/scripted-year-baseline.json` seed 1 `profitCents: −470,673`, `profitable:false` (seeds 2/3 positive); `README.md:3-7`. `src/farmbench/engine/scoring.ts:252-368` has no drainage bucket. `src/farmbench/runner/lifecycle-drivers-environmental.ts:6-13` lenses exclude drainage/flood.
- **Why it blocks:** the prompt's example seed cannot reward the persona's edge, and there is no score-level proof that drainage/fast response pays.
- **Fix:** add a drainage NAV line and a `flood_response` lens counterfactual; publish a profitable flood-response scenario baseline with the reference-year profitability floor enforced.

### F-05 — Medium-High — Pond depth observation is an inert proxy

- **Evidence:** `pondDepthMm = max(0, WFPS−0.85) × saturationMm × const` in `src/farmbench/engine/observe-views.ts:1177-1182` and `src/farmbench/tools/registry/observability.ts:1100-1101`. The real `pondDepthMmForField` (`tile-drainage.ts:175-186`) is uncalled. With WFPS ≤ 0.348 the reported value is always 0.
- **Why it blocks:** the agent is told there is never standing water, so it cannot perceive or time a flood response.
- **Fix:** persist `drainageNightEffects(...).pondDepthMm` on the field and read it in both observation paths; add a test where a forced rain window yields `pondDepthMm > 0`.

### F-06 — Medium-High — Published magnitudes and containment are not consequential

- **Evidence:** `EVENT_MAGNITUDES.flood` and `eventMagnitude` (`src/farmbench/engine/events-breadth.ts:15,56`) are observation-only for agronomy; `agronomy.ts:999,1198` use flat `0.7`/`0.5`. `incidentContainmentRate` (`emergency-response.ts:498-506`) has no caller; `scoreFarmRun` never reads it. (Asset damage *does* use `eventSeverityMagnitude` at `events.ts:554-558`.)
- **Why it blocks:** severity and response quality do not differentiate crop loss or the leaderboard signal.
- **Fix:** scale crop flood factors by `eventMagnitude('flood', severity)` and include state-derived containment in `scoreFarmRun` evidence with a counterfactual.

### F-07 — Medium — `pump` action and storm/flood crop factors lack physical effect

- **Evidence:** `applyPlaybookAssetEffect` (`emergency-response.ts:171-206`) ignores `pump`; no field water state is mutated by a response. Crop work-block/quality/kill factors are boolean (`agronomy.ts:711-715,999,1067`).
- **Why it blocks:** the "pump standing water" playbook step is a paid no-op for the crop.
- **Fix:** route `pump` through the drainage/pond helpers to change `field.pondDepthMm`/`soil.waterMm` and scale the work block/drown gate by the resulting pond depth.

### F-08 — Medium — No tool-level driver for the persona

- **Evidence:** `flood_response` driver (`lifecycle-drivers.ts:813-829`) runs the generic scripted farm year; it never calls `install_tile`, `respond_to_incident` or `plant_field {replant:true}` through the dispatcher.
- **Why it blocks:** reachability of the end-to-end tool loop is not demonstrated by any shipped driver.
- **Fix:** add a scripted driver that performs those tool calls on a flood-opening seed and publishes the score band.

## Resolved since the prior audit (verified in current source, not reported as gaps)
- `install_tile` tool + cost + `FieldDrainage` write: `src/farmbench/tools/registry/field-work.ts:911-971` (was F-01).
- Dynamic WFPS drown gate: `src/farmbench/engine/agronomy.ts:1067` and `crop-zones.ts:1157-1167` (was static saturation, F-03).
- Flood event auto-opens incident: `src/farmbench/engine/events.ts:474-503` (was F-04).
- Playbook steps/deadline exposed in results and observation: `emergency-response.ts:265-315,469-496`, `observe-views.ts:945-960` (was F-05).
- Real playbook asset effects + per-night flood damage to NAV: `emergency-response.ts:171-206`, `infrastructure-assets.ts:461-525` (was F-06 mechanics).
- `soilTrafficabilityReason` called and threshold-unified: `src/farmbench/engine/soil.ts:400-418` (was F-07).
- Rain accumulator and schema args (`install_tile`, `respond_to_incident`, etc.): `weather.ts:103-121`, `input-schema-fallbacks.json` (was F-08/schema gaps).
- Replant widened to `failed || replantRecommended` and `get_replant_advice` exposed: `crop-completion.ts:445-455`, `observability.ts:1261-1316` (was F-10).
- Storm blowout + `repair_tile` settlement: `agronomy-field-weather.ts:84-114`, `crop-interventions.ts:140-184` (F-12 working).

## Recommended fix order
1. F-01 (make floods reachable) and F-02 (make tile move water) — without these nothing in the loop fires.
2. F-03 (reachable ponding/wet thresholds) — enables stages 1–3 and 5.
3. F-04 (profitability + drainage NAV + counterfactual) and F-05 (perception of real ponding).
4. F-06, F-07 (severity/containment and pump consequences).
5. F-08 (public tool-level driver proving the loop).
