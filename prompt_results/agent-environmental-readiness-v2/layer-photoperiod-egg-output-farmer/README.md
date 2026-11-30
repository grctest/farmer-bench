# layer-photoperiod-egg-output-farmer — agentic readiness audit (v2, renewed 2026-11-30)

## Verdict

**The lay multiplier reaches the nightly egg lot, molt suppresses output, the light tool enforces 8-18 h invariants and the programme advances nightly; those prior items stay resolved. Four gaps remain (3 Medium, 1 Low): status omits the clock/age factor, lighting is free, no paired lighting counterfactual exists, and the posting-authority citation is stale.**

Evidence: **source-verified** (current `src/` / `lat.md` reads) and **committed-artifact** (checked-in runner/lens/baseline config). No live provider, no test suite and no runtime probe this pass; no files outside the assigned folder modified.

## Lens

One narrow environmental lens: light hours around the 14-hour stimulatory point multiply egg output, with molt suppressing it further

## Design docs read first

`lat.md/livestock.md#Poultry lifecycle and hatchery` — layers and lighting. `lat.md/livestock-systems.md#Nutrition and growth` — feed and production. `lat.md/crops.md#Crop development` — seasonal day length. `lat.md/enterprise-economics.md#Chains and sale paths` — how egg grade reaches cash. root `README.md`.

## Key source symbols (source-verified)

- poultry.ts#layerLayMultiplier (:444), #STIMULATORY_LIGHT_HOURS=14 (:35), #advanceLayerProgramNight (called labor-system.ts:779), #poultryFlockObservation, #poultryNextActions (:757)
- automation-effects.ts#EGG_CENTS_PER_DOZEN (:51)
- tools/registry/poultry.ts; market-system.ts; scoring.ts#computeNav

## Stage documents

1. [Orientation](stage-1-orientation.md) · 2. [Light Programme](stage-2-light-programme.md) · 3. [Lay Response](stage-3-lay-response.md) · 4. [Night Write](stage-4-night-write.md) · 5. [Profit](stage-5-profit.md)

## Finding count: 4 (3 Medium, 1 Low); 1 resolved since the prior audit

1. **Medium** — Status omits the clock/age factor.
2. **Medium** — Lighting is free.
3. **Medium** — No paired lighting counterfactual lens.
4. **Low** — Stale posting-authority citation.
- **Resolved:** Lay multiplier not reaching egg lot / molt not suppressing / unbounded tool / no Night advance.

Full ranking, exact fixes and positive/negative regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).
