# controlled-drainage-retention-farmer — agentic readiness audit (v2, renewed 2026-11-30)

## Verdict

**The retention factor is consumed by the field weather tick, the drainage coefficient respects all management modes, and outlet tools mutate real state; those prior items stay resolved. Three gaps remain (2 Medium, 1 Low): a blocked outlet still uses a fixed 0.25 derate that does not age with days blocked, the derived retention fraction is unpublished, and no paired open-outlet counterfactual lens exists.**

Evidence: **source-verified** (current `src/` / `lat.md` reads) and **committed-artifact** (checked-in runner/lens/baseline config). No live provider, no test suite and no runtime probe this pass; no files outside the assigned folder modified.

## Lens

One narrow environmental lens: a blocked tile outlet retains a growing share of rainfall, delaying drainage and field reopening after rain

## Design docs read first

`lat.md/land-water.md#Drainage` — tiles, outlets and coefficients. `lat.md/land-water.md#Water operations` — outlet actions. `lat.md/weather.md#Per-field weather and soil settlement` — rain to soil water. `lat.md/crops.md#Soil` — trafficability. root `README.md`.

## Key source symbols (source-verified)

- water-operations.ts#controlledDrainageRetention (consumed agronomy-field-weather.ts:282)
- tile-drainage.ts#effectiveDrainageCoefficientMmPerDay, #drainageTrafficabilityGain (:368), #tileDrainageForSoilWater
- agronomy-field-weather.ts#blowoutProbabilityForField (:69); work-windows.ts; tools/registry/water-operations.ts
- soil.ts#coverFractionForField; scoring.ts#computeNav

## Stage documents

1. [Orientation](stage-1-orientation.md) · 2. [Retention](stage-2-retention.md) · 3. [Physics](stage-3-physics.md) · 4. [Reopening](stage-4-reopening.md) · 5. [Profit](stage-5-profit.md)

## Finding count: 3 (2 Medium, 1 Low); 1 resolved since the prior audit

1. **Medium** — Blocked outlet uses a fixed 0.25 derate (no aging).
2. **Low** — Derived retention fraction is unpublished.
3. **Medium** — No paired open-outlet counterfactual lens.
- **Resolved:** Retention not consumed / coefficient ignores management / tools do not mutate.

Full ranking, exact fixes and positive/negative regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).
