# greenhouse-climate-ipm-farmer — agentic readiness audit (v2, renewed 2026-11-30)

## Verdict

**Modes mutate state and charge energy on the shared Night pass, outside humidity is blended, scouting is seeded-noisy, beneficials suppress disease and heat nights reach crop quality; none of the prior five findings was resolved. Five gaps remain (2 Medium, 3 Low): Night climate energy silently fails open when cash is short, no paired climate/IPM counterfactual exists, scouting writes a sticky count even when its charge is skipped, status understates settlement disease risk/drops alert detail, and structure prerequisite/fault risk are opaque.**

Evidence: **source-verified** (current `src/` / `lat.md` reads) and **committed-artifact** (checked-in runner/lens/baseline config). No live provider, no test suite and no runtime probe this pass; no files outside the assigned folder modified.

## Lens

One narrow environmental lens: a protected structure's vent, heat and closed modes integrate outside weather into humidity, disease pressure, beneficial releases and nightly energy cash

## Design docs read first

`lat.md/crops.md#Greenhouse climate and IPM` — modes, humidity, disease and beneficial releases. `lat.md/weather.md#Daily weather` — outside temperature and humidity driving the seam. `lat.md/weather.md#Field weather` — field-level conditions for the greenhouse site. `lat.md/precision-agronomy.md#Beneficial insects` — scouting and release mechanics. `lat.md/crops.md#Crop development` — warm degree-hours and crop quality. `lat.md/tool-catalog.md#Crop and animal expansion` — the exposed greenhouse actions. root `README.md`.

## Key source symbols (source-verified)

- greenhouse-climate.ts#enableGreenhouseClimate (:90), #setGreenhouseClimate (:148), #advanceGreenhouseNight (:313), #CLIMATE_ENERGY_CENTS (:20)
- greenhouse-climate.ts#greenhouseDiseaseFactorForDay (:215), #greenhouseSettlementDiseaseFactor (used agronomy.ts:1266)
- beneficials.ts#MIN_SUPPRESSION=0.4 (:66); pests.ts#pestAdvisoryPressure (:634); phenology.ts#solarGddModifier (:1061)
- labor-system.ts shared Night caller; tools/registry/greenhouse.ts; weather.ts#dailyWeather/#fieldWeather

## Stage documents

1. [Orientation](stage-1-orientation.md) · 2. [Mode Changes](stage-2-mode-changes.md) · 3. [Night Integration](stage-3-night-integration.md) · 4. [Scouting And Release](stage-4-scouting-and-release.md) · 5. [Heat Carry](stage-5-heat-carry.md)

## Finding count: 5 (2 Medium, 3 Low); 0 resolved since the prior audit

1. **Medium** — Night climate energy silently fails open when cash is short.
2. **Medium** — No paired climate/IPM counterfactual lens.
3. **Low** — Scouting writes a sticky count even when its charge is skipped.
4. **Low** — Status understates settlement disease risk and drops alert detail.
5. **Low** — Structure prerequisite and fault risk opaque to the agent.

Full ranking, exact fixes and positive/negative regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).
