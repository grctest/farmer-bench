# stock-water-freezing farmer — audit index (renewed 2026-11-30)

**Lens:** Hard freezes lock stock water, cutting the drinkable share and blocking rotation; heated troughs and reserve planning rescue the herd.

**Verdict:** Freeze physics and heater mutations are live and consequential, but the rotation tool's temperature default, alert coverage and weather-source split can mislead an agent. 6 open findings (2 high, 3 medium, 1 low); none fully resolved. A shared `effectiveWaterHeated` reader and the published counterfactual are partial improvements only.

Re-verified against current `src/` and non-test `lat.md` plus root `README.md`. Findings were re-checked against current source and only those still reproducing are listed as open.

## Evidence legend

- `[source-verified]` — direct read of the cited symbol in current `src/`.
- `[committed-artifact]` — declared lens present in `docs/reference/scripted-year-baseline.json` (read only; not modified).

No live model provider or test suite was run. No source, test, config, `lat.md`, prompt, or golden/reference artifact was modified during this renewal.

## Stage map

| Stage | Status | One-line current result |
|---|---|---|
| Stage 1 — Orientation | Partial | Freeze threat visible, but the check tool uses raw weather (F4). |
| Stage 2 — Freeze fraction | Works | `waterFreezeFraction` is real, deterministic and heated-aware. |
| Stage 3 — Water quality and reserves | Works | Frozen water reduces usable reserves and drives thirst/mortality. |
| Stage 4 — Heated troughs | Partial | Heaters mutate water state, but two writer seams can disagree (F3). |
| Stage 5 — Rotation | Broken | Rotation tools default tMinC to 10 C, admitting moves onto frozen water (F1). |
| Stage 6 — Alerts | Partial | Frost-arm/trough alerts exist, but no forecast freeze alert for unchecked herds (F2, F6). |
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
- `findings-and-fixes.md` — severity-ranked findings, exact file/symbol fixes, positive/negative regression scenarios, and re-verified status.

Each stage document also carries a `## Renewal (current source)` paragraph naming the live symbols. No `verification.md` exists in this folder, so no verification renewal note was appended.
