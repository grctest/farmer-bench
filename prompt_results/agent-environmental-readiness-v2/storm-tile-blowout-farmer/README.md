# Audit: storm-tile-blowout farmer (v2)

**Verdict: Partially ready.** Storm-linked blowout probability is now reachable (convective wind gusts), blowouts reduce drainage capacity, a direct `repair_tile` tool and a `get_drainage_risk` read exist, and sediment/waterway loss is called in the agronomy tick. The core gap is that drainage capacity still does not reach yield in practice — `drainedWaterloggingFactor`'s 0.85 WFPS threshold sits above any water level shipped physics produces — so blowouts are NAV-neutral except a negligible erosion debit.

**Lens:** storm-driven tile blowouts and erosion; the edge is keeping drainage capacity intact. Scope excludes nutrient recommendations, pest control and marketing except where a drainage decision changes them.

**Method:** original source re-analysis; non-test `lat.md/*.md` + root `README.md` for intent. No source/lat.md changes, no live model provider. `bun` unavailable, so claims are source-verified; profit evidence is the committed reference artifact.

## Stage documents

1. [Orientation](stage-1-orientation.md)
2. [Storm signal](stage-2-storm-signal.md)
3. [Blowout](stage-3-blowout.md)
4. [Repair](stage-4-repair.md)
5. [Nightly wiring](stage-5-nightly-wiring.md)
6. [Sediment](stage-6-sediment.md)
7. [Profit](stage-7-profit.md)

## Key design docs

- `lat.md/land-water.md#Drainage` — tile capacity, blowout probability, repairs and sediment.
- `lat.md/weather.md#Daily weather`, `#Field weather` — storm rain and wind inputs.
- `lat.md/crops.md#Soil` — erosion, waterlogging and trafficability gates.
- `lat.md/tool-domains.md#Work-order tools`, `#Schema fallbacks`; `lat.md/tool-catalog.md`.

## Key source symbols

`tile-drainage.ts#stormTileBlowoutProbability` (`src/farmbench/engine/tile-drainage.ts:390`), `#applyTileBlowout` (:442), `#repairTileBlowout` (:461), `#effectiveDrainageCoefficientMmPerDay` (:117), `#drainedWaterloggingFactor` (:193), `#waterwaySedimentLossKgHa` (:488); nightly wiring in `agronomy-field-weather.ts:84-155` and `agronomy.ts:770-783,973-978`; tools `registry/infrastructure.ts#repair_tile:627`, `registry/observability.ts#get_drainage_risk:1057`.

## Bottom line

**Works:** wind/rain storm intensity is reachable via convective gusts on ≥20 mm days; blowout reduces the effective coefficient to 15% and degrades tile/waterway condition; repair restores it at an engine-derived cost; blowout is evaluated every phase; sediment is included in erosion; risk/capacity reads are exposed.

**Broken for an agent:** drainage/blowout has no yield effect because the waterlogging threshold is unreachable; no drainage-aware opening (only a $38k opt-in install); no repair-vs-neglect counterfactual; sediment consequence is economically negligible; duplicate `agronomy.ts.new` persists.

See [findings-and-fixes.md](findings-and-fixes.md) for the ranked list and fix order.
