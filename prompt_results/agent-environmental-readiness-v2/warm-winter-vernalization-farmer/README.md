# Audit: warm-winter-vernalization-farmer — audit index (re-run against current source)

**Lens:** A warm winter fails the chilling requirement so a winter crop never joints/heads, independent of calendar GDD, and the shortfall reaches the agent and yield.

**Verdict:** The suspected dead/advisory seam is resolved: chill is credited at Night from soil temperature, gates GDD and reaches yield. 3 open findings (2 medium, 1 low) are observability/proof gaps, not dead mechanics.

Re-run against current `src/` and `lat.md` at working tree `b170effb`. Every file in this folder was fully rewritten; stale prior content was replaced. Every claimed gap was re-checked and only gaps that still reproduce are listed as open; items that no longer reproduce are in the resolved table of `findings-and-fixes.md`.

## Evidence legend

- `[source-verified]` — direct read of the cited symbol in current `src/` at working tree `b170effb`.
- `[runtime-probed]` — pure-function probe with `node --experimental-strip-types` against current `src/` (no live model provider, no state writes).
- `[committed-artifact]` — design intent read from `lat.md/*.md` (non-test) and root `README.md`, both read only.

No live model provider was invoked. No source, test, config, `lat.md`, prompt, or golden/reference artifact was modified.

## Stage map

| Stage | Status | One-line current result |
|---|---|---|
| Stage 1 — Orientation | Partial | Progress and satisfied flag are visible, but raw hours and requirement are not. |
| Stage 2 — Chilling accrual | Works | Only the documented cold band accrues full hours; a warm winter leaves the stand short. |
| Stage 3 — Development gate | Works | vernalizationProgress/Satisfied gate effective GDD and therefore stage advance. |
| Stage 4 — Provisional haircut | Works | Late winter-wheat planting haircut reaches yield potential at settlement. |
| Stage 5 — Recovery | Partial | One real cash outcome per year is settled; the season-level warm-winter counterfactual is unproven. |

## Design docs consulted

`lat.md/crops.md#Crop development` and `#Planting timing and weather losses`, `lat.md/weather.md#Daily weather`, `lat.md/spatial-realism.md`, plus root `README.md`. [committed-artifact]

## File index

- `stage-1-orientation.md` — Stage 1 — Orientation.
- `stage-2-chilling-accrual.md` — Stage 2 — Chilling accrual.
- `stage-3-development-gate.md` — Stage 3 — Development gate.
- `stage-4-provisional-haircut.md` — Stage 4 — Provisional haircut.
- `stage-5-recovery.md` — Stage 5 — Recovery.
- `findings-and-fixes.md` — severity-ranked open findings, exact file/symbol fixes, and re-verified resolved items.

## Bottom line

- **Works:** 600 h winter-wheat requirement, cold-band accrual, GDD gate, planting haircut and one real cash outcome per year.
- **Broken/missing:** field status omits raw chilling hours and requirement, the main observation payload has no vernalization fields, and no paired lens.
- **Resolved since prior run:** the suspected write-only satisfaction flag / uncalled haircut — both now have live settlement callers.
