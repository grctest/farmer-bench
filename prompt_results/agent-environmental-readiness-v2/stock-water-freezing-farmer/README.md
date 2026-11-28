# Stock-water-freezing farmer — audit index

**Lens:** hard freezes locking stock water, cutting drinkable share and blocking rotation, with heated troughs and reserve planning rescuing the herd. **Verdict: freeze physics and heater actions are real, but the tool thresholds and alert surface are weak — 6 findings (2 high, 3 medium, 1 low), none resolved since the prior audit.**

Re-run against current `src/` (working tree `b22a8a34`). Claims re-checked by direct source reads; no prior finding was resolved (see `findings-and-fixes.md`).

## Evidence legend

- `[source-verified]` — direct read of the cited current source symbol.
- `[runtime-probed]` — not used (no `bun` runner).
- `[committed-artifact]` — prior committed deliverable used only for before/after comparison.

## Stage map

| Stage | Status | One-line current result |
|---|---|---|
| 1 Orientation | Partial | Freeze threat visible via reads, but the check tool uses raw weather (M4) |
| 2 Freeze fraction | Works | `waterFreezeFraction` real and deterministic |
| 3 Water quality and reserves | Works | Frozen water reduces usable reserves and drives mortality |
| 4 Heated troughs | Partial | Heaters mutate state, but two writer seams can disagree (M3) |
| 5 Rotation | Broken | Rotation tools default tMinC to 10 °C, admitting moves onto frozen water (H1) |
| 6 Alerts | Partial | Frost-arm/trough alerts exist, but no forecast freeze alert for unchecked herds (H2, L6) |
| 7 Profit | Works-with-caveat | Heater/reserve planning is consequential but the agent can be misled |

## Design docs consulted

`lat.md/land-water.md#Water operations` (87), `lat.md/nutrient-herd-detail.md#Reserves and mortality` (57), `lat.md/weather.md#Daily weather` (7), `lat.md/tool-domains.md#Registry groups`/`#Schema fallbacks`, plus `README.md`.

## File index

- `stage-1-orientation.md`, `stage-2-freeze-fraction.md`, `stage-3-water-quality-and-reserves.md`, `stage-4-heated-troughs.md`, `stage-5-rotation.md`, `stage-6-alerts.md`, `stage-7-profit.md`.
- `findings-and-fixes.md` — severity-ranked findings and exact fixes.
