# wet-traffic-compaction-farmer — agentic readiness audit (v2, renewed 2026-11-30)

## Verdict

**Persistent compaction is written once by wet-field operations and read by a single bounded yield-factor model; the previously dead helper and divergent yield reader stay resolved. Two gaps remain (1 Medium, 1 Low): operation-time uplift still uses static saturation instead of live water-filled pore space, and no paired wet-traffic counterfactual lens exists.**

Evidence: **source-verified** (current `src/` / `lat.md` reads) and **committed-artifact** (checked-in runner/lens/baseline config). No live provider, no test suite and no runtime probe this pass; no files outside the assigned folder modified.

## Lens

One narrow environmental lens: wheel traffic on wet soil permanently adds compaction that degrades infiltration, trafficability and yield until relief is earned

## Design docs read first

`lat.md/crops.md#Soil` — texture, compaction and field capacity. `lat.md/crops.md#Yield and harvest` — compaction as a yield multiplier. `lat.md/crops.md#Tillage strategy and field plans` — tillage relief and retained compaction. `lat.md/weather.md#Daily weather` — rain and thaw that make soil trafficable or not. `lat.md/spatial-internals.md` — cell infiltration and compaction modifiers. root `README.md`.

## Key source symbols (source-verified)

- soil-grading.ts#compactionUplift, #compactionYieldFactor (:125, used at :458)
- crop-completion.ts:1054 (uplift applied), crop-operations.ts (tillage/planting writes)
- work-windows.ts#workWindowOperationForOrder (:229)
- soil.ts#coverFractionForField, #slopePctForField

## Stage documents

1. [Orientation](stage-1-orientation.md) · 2. [Wet Window Decision](stage-2-wet-window-decision.md) · 3. [Compaction Debit](stage-3-compaction-debit.md) · 4. [Relief](stage-4-relief.md) · 5. [Consequence](stage-5-consequence.md)

## Finding count: 2 (1 Medium, 1 Low); 1 resolved since the prior audit

1. **Medium** — Operation-time uplift uses static saturation, not live WFPS.
2. **Low** — No paired wet-traffic counterfactual lens.
- **Resolved:** Dead compaction helper and divergent yield-factor reader.

Full ranking, exact fixes and positive/negative regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).
