# hay-windrow-weather-farmer — agentic readiness audit (v2, renewed 2026-11-30)

## Verdict

**Weather-derived cut moisture, real Night cure with spoilage, capped combustion with ledger settlement, the wet-hay refusal, capacity gate, canonical provenance hay lot and alerts/tool exposure are all live in current source. Five gaps remain (2 Medium, 3 Low): exposed crop ids are narrower than cuttable stands, no dedicated forage counterfactual exists, cover_mix moisture is provisional, over-dry hay is not docked at baling, and combustion risk is opaque in status. No prior finding was resolved.**

Evidence: **source-verified** (current `src/` / `lat.md` reads) and **committed-artifact** (checked-in runner/lens/baseline config). No live provider, no test suite and no runtime probe this pass; no files outside the assigned folder modified.

## Lens

One narrow environmental lens: rain, humidity and heat during cutting and curing drive windrow drying, bale moisture, storage spoilage and wet-bale combustion

## Design docs read first

`lat.md/crops.md#Forage enterprise` — cutting, baling and forage storage choices. `lat.md/weather.md#Daily weather` — seeded rain, humidity and heat that drive moisture. `lat.md/weather.md#Forecasts` — what the agent can see before choosing a cut window. `lat.md/crops.md#Yield and harvest` — how field loss and quality reach the lot. `lat.md/environmental-systems.md#Environmental readiness integration` — how environmental quality reaches scoring. root `README.md`.

## Key source symbols (source-verified)

- forage.ts#FORAGE_CROPS (:58), #advanceForageNight (:409), #applyForageWorkOrderCompletion, #forageAlerts (:1140)
- forage-constants.ts#FORAGE_STORAGE; tools/registry-work-order-forage.ts#forageToolEntries (:31)
- soil.ts#coverFractionForField; drying.ts#MAX_DRYING_AIR_TEMP_C (:1036); weather.ts#dailyWeather
- labor-system.ts Night caller of advanceForageNight

## Stage documents

1. [Orientation](stage-1-orientation.md) · 2. [Cut Window](stage-2-cut-window.md) · 3. [Night Cure](stage-3-night-cure.md) · 4. [Baling Gate](stage-4-baling-gate.md) · 5. [Outcome](stage-5-outcome.md)

## Finding count: 5 (2 Medium, 3 Low); 0 resolved since the prior audit

1. **Medium** — Exposed crop ids narrower than cuttable stands.
2. **Medium** — No dedicated forage counterfactual.
3. **Low** — cover_mix cut moisture band is provisional.
4. **Low** — Over-dry hay not docked at baling.
5. **Low** — Combustion risk opaque in status.

Full ranking, exact fixes and positive/negative regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).
