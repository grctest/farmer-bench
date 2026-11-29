# Hay-windrow-weather farmer — agentic readiness audit (v2, current-source re-run)

## Verdict

**Weather-derived cut moisture, real Night cure with rain/heat, state-derived storage spoilage and capped combustion with ledger settlement, the wet-hay/severe-moisture refusal, capacity gate, canonical provenance `hay` lot and bounded quality factor, alerts and the exposed `manage_forage` tool are all live; five gaps remain (2 Medium, 3 Low).** Forged moisture/quality labels cannot enter these paths. The two Medium gaps are a tool/engine crop-id mismatch and the absence of a dedicated forage counterfactual. No prior finding was resolved this pass.

Evidence labels: **source-verified** (current `src/` / `lat.md` reads). No live provider; no files outside the assigned folder modified.

## Lens

Rain, humidity and heat during cutting/curing only: do they drive windrow drying, bale moisture, storage spoilage and wet-bale combustion, and does a fixed-seed year show a real delta? Out of scope: unrelated tech trees except where this lens depends on them; no weather/physics/scoring constants changed.

## Design docs read first

`lat.md/crops.md#Forage enterprise`, `lat.md/weather.md#Daily weather`, `lat.md/weather.md#Forecasts`, `lat.md/crops.md#Yield and harvest`, `lat.md/environmental-systems.md#Environmental readiness integration`, root `README.md`.

## Key source symbols (source-verified)

- `forage.ts#FORAGE_CROPS` (`:51-74`, alfalfa + cover_mix), `#isForageCropId` (`:86`), `#FORAGE_COMPATIBLE_STANDS` (`:91-96`, adds clover/vetch/cereal_rye), `#cutForage` (~`:319-360`, `dailyWeather`-derived moisture), `#advanceForageNight` (`:408`), `#baleForage` (~`:662-760`, `moistureFactor` at `:675-676`), `#forageAlerts` (`:1126`), `#applyForageWorkOrderCompletion` (`:941`).
- `forage-constants.ts#FORAGE_STORAGE` (`:7`), `#FORAGE_STORAGE_CAPACITY_KG` (`:22`).
- `tools/registry-work-order-forage.ts#forageToolEntries` (`:56` validates with `isForageCropId`; per-lot status at `:140-165` shows `combustionRiskPct` but no expected loss).
- `weather.ts#dailyWeather` (`:322`).
- `runner/lifecycle-drivers-environmental.ts:1429` has only the `58-forage-seed-byproduct-farmer` forage lens.

## Stage documents

1. [Orientation](stage-1-orientation.md) · 2. [Cut window](stage-2-cut-window.md) · 3. [Night cure](stage-3-night-cure.md) · 4. [Baling gate](stage-4-baling-gate.md) · 5. [Outcome](stage-5-outcome.md)

## Finding count: 5 (2 Medium, 3 Low); 0 resolved this pass

1. **Medium** — exposed crop ids narrower than cuttable stands (`:51-96` vs tool `:56`).
2. **Medium** — no dedicated forage counterfactual (`:1429`).
3. **Low** — `cover_mix` cut moisture band is provisional (`:51-74`, `:319-360`).
4. **Low** — over-dry hay not docked at baling (`:675-676`).
5. **Low** — combustion risk opaque in status (`registry-work-order-forage.ts:140-165`).

Full ranking and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).
