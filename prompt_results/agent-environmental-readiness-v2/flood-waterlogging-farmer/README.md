# Flood & waterlogging farmer — agentic readiness audit (v2, original analysis)

**Verdict: Partially ready.** Core gap: the entire flood-incident/playbook chain is wired and mechanically real, but floods never occur in a default fixed-seed year (0 hits for seeds 1–3, and the `flood_response` driver's shock-frequency override is silently discarded), while the tile-drainage water-removal helper that would make drainage actually shed water has no production caller.

- **Lens:** prolonged rain ponds fields, blocks fieldwork, drowns crops; drainage and flood playbooks decide recovery.
- **Method:** read current source (no live model provider); traced all six section-3 stages for *exposed / reachable / functional*; used read-only bun probes from a temp copy for WFPS and event-trigger reachability.
- **Design intent read:** `lat.md/land-water.md#Drainage`, `lat.md/weather.md#Daily weather` + `#Work windows`, `lat.md/environmental-systems.md#Environmental readiness integration`, `lat.md/crops.md#Soil` + `#Yield and harvest`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `lat.md/simulation.md`, `lat.md/architecture.md`, `lat.md/scoring.md`, `lat.md/scheduler.md`, `README.md`.

## Stage index

| Stage | File | Status |
|---|---|---|
| 1 Drainage & trafficability orientation | [stage-1-drainage-and-trafficability-orientation.md](stage-1-drainage-and-trafficability-orientation.md) | Works (perception), pond proxy inert |
| 2 Rainfall ponding | [stage-2-rainfall-ponding.md](stage-2-rainfall-ponding.md) | Broken (unreachable) |
| 3 Tile drainage relief & field reopening | [stage-3-tile-drainage-relief-and-field-reopening.md](stage-3-tile-drainage-relief-and-field-reopening.md) | Broken (dead water-removal helper) |
| 4 Flood incident playbook response | [stage-4-flood-incident-playbook-response.md](stage-4-flood-incident-playbook-response.md) | Wired but unreachable |
| 5 Replant or write-off | [stage-5-replant-or-write-off.md](stage-5-replant-or-write-off.md) | Partly wired; drown trigger unreachable |
| 6 Profit | [stage-6-profit.md](stage-6-profit.md) | Broken (seed 1 loss, no drainage NAV) |

## What works now
- `install_tile` is a real tool that posts a balanced ledger entry and stores `FieldDrainage` (`src/farmbench/tools/registry/field-work.ts:911-971`); fallback schema exposes `fieldId`, `spacingM`, `depthM`, etc. (`src/farmbench/tools/input-schema-fallbacks.json`).
- Flood events auto-open incidents with playbook steps, costs and deadline exposed in tool results and `Observation` (`src/farmbench/engine/events.ts:474-503`, `src/farmbench/engine/emergency-response.ts:265-315`, `src/farmbench/engine/observe-views.ts:945-960`).
- Playbook actions mutate assets: `move_machinery` → `floodSafe`, `sandbag` → `floodProtected`, blocking real per-night flood damage (`src/farmbench/engine/emergency-response.ts:171-206`, `src/farmbench/engine/infrastructure-assets.ts:461-525`).
- Dynamic WFPS drown gate and waterlogging factor replaced static saturation (`src/farmbench/engine/agronomy.ts:977-978,1067`; `src/farmbench/engine/crop-zones.ts:1157-1167`).
- `get_drainage_risk`, `get_field_status`, `soilTrafficabilityReason`, rain accumulators are observable (`src/farmbench/tools/registry/observability.ts:250-315,1057-1124`; `src/farmbench/engine/weather.ts:103-121`).

## What is broken / missing
- Flood incidence is unreachable: 0 flood event triggers on seeds 1/2/3 at the catalog's 5% annual rate; `shockFrequencyMultiplierFor` rejects the driver's `shockFrequencyMultiplier: 2` (>1) and falls back to `1`, so `flood_response` never elevates risk (`src/farmbench/engine/run-config.ts:327-340`, `src/farmbench/runner/lifecycle-drivers.ts:708-712`).
- Tile drainage does not move water: `dailyTileDrainageMm`/`tileDrainageForSoilWater` have no production caller; the live flux call never passes `tileDrainageMm` (`src/farmbench/engine/agronomy-field-weather.ts:203-211`, `src/farmbench/engine/soil.ts:468-479`).
- WFPS peaks ~0.35 on seed 1 (probe), so the 0.85 waterlogging-stress and 0.99 drown thresholds never fire from rain; `pondDepthMm` is a WFPS proxy that is always 0, and `pondDepthMmForField` is dead.
- Magnitudes published for `flood` are not applied to agronomy settlement (`eventMagnitude` absent from `agronomy.ts`).
- Seed 1 is unprofitable (−470,673¢) in `docs/reference/scripted-year-baseline.json`; no drainage NAV bucket and no flood-response counterfactual lens.

Full ranking and fixes: [findings-and-fixes.md](findings-and-fixes.md).
