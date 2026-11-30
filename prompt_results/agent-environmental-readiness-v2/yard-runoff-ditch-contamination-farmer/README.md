# yard-runoff-ditch-contamination-farmer — agentic readiness audit (v2, renewed 2026-11-30)

## Verdict

**Conveyance-aware sediment is consumed in live settlement, helper math and Night maintenance are live, and the manure complaint path works; those prior items stay resolved. Two gaps remain (1 High, 1 Medium): containment is hardcoded at the only Night caller so routing never yields a complaint, and there is no enabling yard-status readout for containment/ditch distance/last rain.**

Evidence: **source-verified** (current `src/` / `lat.md` reads) and **committed-artifact** (checked-in runner/lens/baseline config). No live provider, no test suite and no runtime probe this pass; no files outside the assigned folder modified.

## Lens

One narrow environmental lens: rain on an uncontained yard routes effluent toward the ditch and raises contamination risk through a single conveyance share

## Design docs read first

`lat.md/land-water.md#Drainage` — outlets, conveyance and sediment. `lat.md/environmental-systems.md#Manure management` — yard storage and runoff. `lat.md/community-welfare.md#Community standing` — complaint consequence. `lat.md/weather.md#Daily weather` — rain events that drive routing. root `README.md`.

## Key source symbols (source-verified)

- tile-drainage.ts#yardRunoffRouting (:683), #waterwayConveyanceShare (:361), #waterwaySedimentLossKgHa (:615), #drainageNightEffects
- automation.ts#advanceDrainageNight (:227, caller at :414 with yardRunoffTowardDitch:false / contained:true at :244-245)
- soil.ts#runoffForField; community.ts#WATER_SETBACK_MIN_DISTANCE_M, #WATER_SETBACK_NEIGHBOUR_ID; water-rights.ts#fieldSetbackDistancesFromFeatures (:1084)

## Stage documents

1. [Orientation](stage-1-orientation.md) · 2. [Routing](stage-2-routing.md) · 3. [Conveyance](stage-3-conveyance.md) · 4. [Consequence](stage-4-consequence.md) · 5. [Profit](stage-5-profit.md)

## Finding count: 2 (1 High, 1 Medium); 1 resolved since the prior audit

1. **High** — Hardcoded containment neutralises routing at its only Night caller.
2. **Medium** — No enabling yard-status readout for containment/ditch distance/last rain.
- **Resolved:** Read-only conveyance share / Night maintenance / manure complaint path.

Full ranking, exact fixes and positive/negative regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).
