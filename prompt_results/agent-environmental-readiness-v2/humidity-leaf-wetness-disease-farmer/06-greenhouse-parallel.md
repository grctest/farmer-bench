# Stage 6 — Greenhouse parallel

Question: does greenhouse humidity drive a real disease factor for covered crops?

## Evidence

- `runtime-probed` (seed 1, dispatcher):
  - `build_protected_structure { fieldId: "F-001", structureKind: "greenhouse" }` → **OK**, `costCents: 6,000,000`.
  - `manage_greenhouse { action: "enable", fieldId: "F-001" }` without a structure → **PREREQUISITE** (the documented gate).
  - After build: `manage_greenhouse enable` → OK; `climate { mode: "closed", targetHumidityPct: 92 }` → OK.
  - Observation `fields[0].greenhouse` → `{ humidityPct: 92, mode: "closed", targetHumidityPct: 92, diseaseFactor: 1.7 }`.
  - `manage_greenhouse status` on day 1 → `diseaseFactor: 1.6442` (blended with the live outside RH), `alerts: ["greenhouse:humidity:F-001"]`.
  - Pure `greenhouseDiseaseFactor` at 70/80/90/98% → 1.00 / 1.10 / 1.60 / 2.00.
  - `greenhouseDiseaseFactorForDay` on day 200: `mode: vent` → 1.00, `mode: closed` → 1.20 at 85% inside humidity (outside RH pulls the blend down).
- `source-verified`:
  - `src/farmbench/engine/greenhouse-climate.ts#MOLD_HUMIDITY_THRESHOLD = 78` (line 34), `greenhouseDiseaseFactor` (line 228) raises 1 → up to 2.0, reduced 0.15 per beneficial release (capped 0.5).
  - `greenhouseDiseaseFactorForDay` (line 247) blends inside humidity with outside RH (`vent` 0.35 / otherwise 0.12).
  - `greenhouseSettlementDiseaseFactor` (line 274) adds a bounded heat-mode degree-hour term and is passed into `fieldPestQuality` in `src/farmbench/engine/agronomy.ts` (line 1785).
  - `manage_greenhouse` (`src/farmbench/tools/registry/greenhouse.ts` line 45) exposes enable/disable/climate/scout/beneficials/status; `build_protected_structure` (`crop-animal-expansion.ts` line 206) is the prerequisite asset.
  - `lat.md/crops.md#Greenhouse climate and IPM` documents the 78% threshold, energy costs and settlement hook.

## What works

- The greenhouse loop is reachable and real: build → enable → set climate → read status/observation → disease factor moves with inside humidity and vent/closed mode.
- Humidity-driven disease pressure reaches crop settlement (`greenhouseSettlementDiseaseFactor` feeds `fieldPestQuality`) and an alert is raised above the threshold (`greenhouse:humidity:*`).
- Beneficial releases, sticky-card scouting, controller faults and energy costs are all exposed.

## What is broken / missing for an agent

1. **`greenhouseDiseaseFactorForDay` uses raw `dailyWeather`, not the climate-regime-aware resolver** — a regime-shifted outside RH is not reflected in the humidity blend.
2. **`get_disease_risk` ignores the greenhouse disease factor** — a protected field's greenhouse pressure is not included in the per-field disease band.
3. **`get_field_status` does not include the greenhouse block** (only `get_observation` and `manage_greenhouse status` do), so the field-status orientation read misses a protected crop's main disease signal.
4. The humidity exchange is only 0.12 when `closed`; an agent that simply closes a humid house keeps it humid (correct, but it means venting is the lever and the observation does not publish a "would be X if vented" counterfactual).

## How to fix

- Thread `state.climate` / `weatherForStateRead` into `greenhouseDiseaseFactorForDay`.
- Include `greenhouseClimate.diseaseFactor` in `get_disease_risk` and add the greenhouse block to `get_field_status`.
- (Optional) publish a one-line `ventVentilationEffect` advisory in the greenhouse status.

## Verdict for the stage

**Works.** Greenhouse humidity produces a real, visible, settlement-reaching disease factor; only regime-awareness and read-surface consistency are missing.
