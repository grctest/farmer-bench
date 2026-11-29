# Audit: drought-well-capacity-irrigation-supply farmer — audit index (re-run against current source)

**Lens:** An active drought discounts well capacity so a farm with a valid water right can still be refused irrigation; pumping energy is documented to rise as efficiency falls.

**Verdict:** Severity and capacity discount are live at order time and settlement. 4 open findings (3 medium, 1 low): drought never raises pumping energy, the capacity refusal names no enabling tool, the status readout hides the discounted well capacity, and no paired lens exists.

Re-run against current `src/` and `lat.md` at working tree `b170effb`. Every file in this folder was fully rewritten; stale prior content was replaced. Every claimed gap was re-checked and only gaps that still reproduce are listed as open; items that no longer reproduce are in the resolved table of `findings-and-fixes.md`.

## Evidence legend

- `[source-verified]` — direct read of the cited symbol in current `src/` at working tree `b170effb`.
- `[runtime-probed]` — pure-function probe with `node --experimental-strip-types` against current `src/` (no live model provider, no state writes).
- `[committed-artifact]` — design intent read from `lat.md/*.md` (non-test) and root `README.md`, both read only.

No live model provider was invoked. No source, test, config, `lat.md`, prompt, or golden/reference artifact was modified.

## Stage map

| Stage | Status | One-line current result |
|---|---|---|
| Stage 1 — Orientation | Partial | Severity and catalog source capacity are visible; the purchased well's discounted mm and energy are not. |
| Stage 2 — Severity | Works | Severity comes from active event state, not a caller label. |
| Stage 3 — Feasibility | Partial | Over-capacity passes are refused with numbers but no enabling tool. |
| Stage 4 — Energy | Broken | Pumping energy is charged once per litre but is drought-invariant, contradicting the lower-efficiency doc. |
| Stage 5 — Profit | Partial | A clamped pass is disclosed and settles once; the drought counterfactual is unproven. |

## Design docs consulted

`lat.md/land-water.md#Water rights` and `#Irrigation timing`, `lat.md/weather.md#Climate regimes`, `lat.md/crops.md#Yield and harvest`, plus root `README.md`. [committed-artifact]

## File index

- `stage-1-orientation.md` — Stage 1 — Orientation.
- `stage-2-severity.md` — Stage 2 — Severity.
- `stage-3-feasibility.md` — Stage 3 — Feasibility.
- `stage-4-energy.md` — Stage 4 — Energy.
- `stage-5-profit.md` — Stage 5 — Profit.
- `findings-and-fixes.md` — severity-ranked open findings, exact file/symbol fixes, and re-verified resolved items.

## Bottom line

- **Works:** event-derived severity, 25% well-capacity discount, feasibility refusal, settlement clamp notice and one real yield/cash outcome.
- **Broken/missing:** energy cost is drought-invariant; `WELL_CAPACITY_EXCEEDED` has no enabling tool; status shows catalog source capacity but not the purchased well's discounted mm or energy; no lens.
- **Resolved since prior run:** suspected severity readout that never changes feasibility — severity now feeds both the order gate and the settlement clamp.
