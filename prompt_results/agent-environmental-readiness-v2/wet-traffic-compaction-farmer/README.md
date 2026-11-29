# Audit: wet-traffic-compaction farmer — audit index (re-run against current source)

**Lens:** Wheel traffic on wet soil permanently adds compaction that degrades infiltration, trafficability and yield until relief is earned.

**Verdict:** Compaction is a persisted dynamic state with live writers and a live settlement reader; the suspected dead helper is resolved. 2 open findings (1 medium, 1 low): the operation-time wetness input is static while harvest uses dynamic WFPS, and no paired lens.

Re-run against current `src/` and `lat.md` at working tree `b170effb`. Every file in this folder was fully rewritten; stale prior content was replaced. Every claimed gap was re-checked and only gaps that still reproduce are listed as open; items that no longer reproduce are in the resolved table of `findings-and-fixes.md`.

## Evidence legend

- `[source-verified]` — direct read of the cited symbol in current `src/` at working tree `b170effb`.
- `[runtime-probed]` — pure-function probe with `node --experimental-strip-types` against current `src/` (no live model provider, no state writes).
- `[committed-artifact]` — design intent read from `lat.md/*.md` (non-test) and root `README.md`, both read only.

No live model provider was invoked. No source, test, config, `lat.md`, prompt, or golden/reference artifact was modified.

## Stage map

| Stage | Status | One-line current result |
|---|---|---|
| Stage 1 — Orientation | Works | Compaction, deep compaction, rooting depth, soil moisture and trafficability are disclosed. |
| Stage 2 — Wet-window decision | Works | Trafficability is a real gate on work orders, with an override that charges wear/fuel. |
| Stage 3 — Compaction debit | Partial | Heavy implements stamp real compaction, but wetness at operation time is static. |
| Stage 4 — Relief | Works | Tillage retention, deep ripping and rooting/freeze-thaw relief are real persisted changes. |
| Stage 5 — Consequence | Partial | The persisted compaction reaches final yield and cash via one shared factor; season proof is absent. |

## Design docs consulted

`lat.md/crops.md#Soil`, `#Yield and harvest`, `#Tillage strategy and field plans`, `lat.md/weather.md#Daily weather`, `lat.md/spatial-internals.md`, plus root `README.md`. [committed-artifact]

## File index

- `stage-1-orientation.md` — Stage 1 — Orientation.
- `stage-2-wet-window-decision.md` — Stage 2 — Wet-window decision.
- `stage-3-compaction-debit.md` — Stage 3 — Compaction debit.
- `stage-4-relief.md` — Stage 4 — Relief.
- `stage-5-consequence.md` — Stage 5 — Consequence.
- `findings-and-fixes.md` — severity-ranked open findings, exact file/symbol fixes, and re-verified resolved items.

## Bottom line

- **Works:** wet/heavy uplift, implement-weight stamping, lane halving, tillage relief, freeze-thaw/rooting relief, trafficability gate and harvest yield drag.
- **Broken/missing:** operation-time uplift reads static `soil.saturation` instead of live WFPS; no counterfactual lens.
- **Resolved since prior run:** suspected published-but-uncalled helpers — `compactionUplift` has two live operation callers and `compactionYieldFactor` reaches settlement.
