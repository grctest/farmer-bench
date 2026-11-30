# drought-well-capacity-irrigation-supply-farmer — agentic readiness audit (v2, renewed 2026-11-30)

## Verdict

**Drought severity is derived from active event state, discounts well capacity, gates irrigation feasibility and discharges clamped passes; the prior severity→feasibility wiring stays resolved. Four gaps remain (3 Medium, 1 Low): drought never raises pumping energy, the WELL_CAPACITY_EXCEEDED refusal carries no enabling tool, get_water_status omits the purchased well's discounted capacity/energy, and no paired drought lens exists.**

Evidence: **source-verified** (current `src/` / `lat.md` reads) and **committed-artifact** (checked-in runner/lens/baseline config). No live provider, no test suite and no runtime probe this pass; no files outside the assigned folder modified.

## Lens

One narrow environmental lens: an active drought discounts well capacity and raises pumping energy, so a farm with a valid water right can still be refused irrigation

## Design docs read first

`lat.md/land-water.md#Water rights` — well capacity and feasibility. `lat.md/land-water.md#Irrigation timing` — stage-weighted demand and energy. `lat.md/weather.md#Climate regimes` — drought events and severity. `lat.md/crops.md#Yield and harvest` — the yield consequence of refused water. root `README.md`.

## Key source symbols (source-verified)

- water-rights.ts#droughtSeverityForState, #wellCapacityMm (:270), #checkIrrigationFeasibility (:360), #irrigationEnergyCostCents (:518), #WELL_CAPACITY_EXCEEDED (:471)
- weather.ts#dailyWeather, #weatherYearFor (:1478); agronomy.ts#waterStressKyDiagnostics (:166)
- tools/registry/water.ts, tools/registry/field-work-irrigation-gates.ts:15; scoring.ts#computeNav

## Stage documents

1. [Orientation](stage-1-orientation.md) · 2. [Severity](stage-2-severity.md) · 3. [Feasibility](stage-3-feasibility.md) · 4. [Energy](stage-4-energy.md) · 5. [Profit](stage-5-profit.md)

## Finding count: 4 (3 Medium, 1 Low); 1 resolved since the prior audit

1. **Medium** — Drought never raises pumping energy.
2. **Medium** — WELL_CAPACITY_EXCEEDED refusal carries no enabling tool.
3. **Medium** — get_water_status omits discounted capacity and energy.
4. **Low** — No paired drought counterfactual lens.
- **Resolved:** Unwired severity readout / valid-right / capacity checks.

Full ranking, exact fixes and positive/negative regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).
