# stock-water-freezing farmer — audit index (re-run)

**Lens:** Hard freezes lock stock water, cutting the drinkable share and blocking rotation; heated troughs and reserve planning rescue the herd.

**Verdict:** Freeze physics and heater mutations are live and consequential, but the rotation tool's temperature default, alert coverage and weather-source split can mislead an agent. 6 open findings (2 high, 3 medium, 1 low); none resolved since the prior run.

Re-run against current `src/` and `lat.md` at working tree `b170effb`. All deliverables in this folder were fully rewritten; stale prior content was replaced. Findings were re-checked against current source and only those still reproducing are listed as open.

## Evidence legend

- `[source-verified]` — direct read of the cited symbol in current `src/` at commit `b170effb`.
- `[runtime-probed]` — pure-function probe run with `node --experimental-strip-types` against current `src/` (no live model provider, no state/artifact writes).
- `[committed-artifact]` — declared lens present in `docs/reference/scripted-year-baseline.json` (read only; not modified).

No live model provider was invoked. No source, test, config, `lat.md`, prompt, or golden/reference artifact was modified during this re-run.

## Stage map

| Stage | Status | One-line current result |
|---|---|---|
| Stage 1 — Orientation | Partial | Freeze threat visible via reads, but the check tool uses raw weather (M4). |
| Stage 2 — Freeze fraction | Works | `waterFreezeFraction` is real, deterministic and heated-aware. |
| Stage 3 — Water quality and reserves | Works | Frozen water reduces usable reserves and drives thirst/mortality. |
| Stage 4 — Heated troughs | Partial | Heaters mutate water state, but two writer seams can disagree (M3). |
| Stage 5 — Rotation | Broken | Rotation tools default tMinC to 10 C, admitting moves onto frozen water (H1). |
| Stage 6 — Alerts | Partial | Frost-arm/trough alerts exist, but no forecast freeze alert for unchecked herds (H2, L6). |
| Stage 7 — Profit | Works-with-caveat | Heater/reserve planning is consequential, but the agent can be misled by tool seams. |

## Design docs consulted

`lat.md/land-water.md#Water operations` (87), `lat.md/nutrient-herd-detail.md#Reserves and mortality` (57), `lat.md/weather.md#Daily weather` (7), `lat.md/tool-domains.md#Registry groups`/`#Schema fallbacks`, `lat.md/tool-catalog.md#Field and animals`, plus root `README.md`.

## File index

- `stage-1-orientation.md` — Stage 1 — Orientation.
- `stage-2-freeze-fraction.md` — Stage 2 — Freeze fraction.
- `stage-3-water-quality-and-reserves.md` — Stage 3 — Water quality and reserves.
- `stage-4-heated-troughs.md` — Stage 4 — Heated troughs.
- `stage-5-rotation.md` — Stage 5 — Rotation.
- `stage-6-alerts.md` — Stage 6 — Alerts.
- `stage-7-profit.md` — Stage 7 — Profit.
- `findings-and-fixes.md` — severity-ranked findings, exact file/symbol fixes, and re-verified resolved items.
