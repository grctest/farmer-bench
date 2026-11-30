# thermal-index early-warning farmer — audit index (renewed analysis, 2026-11-30 current-source trace)

**Lens:** THI and wind-chill indices should flag dangerous herd conditions before losses land, and reach the agent in time.

**Verdict:** Renewed 2026-11-30: the 'no live caller' hypothesis remains false, the two-danger payload issue is resolved and the thermal counterfactual is present. **3 findings remain (1 Medium, 2 Low)**: danger rows without enabling tools, duplicated projections, observation-only delivery.

Renewed 2026-11-30 by current-source trace. Findings were re-checked against current `src/` and only those still reproducing are listed as open; closed items are recorded in `findings-and-fixes.md`.

## Evidence legend

- `[source-verified]` — direct read of the cited symbol in current `src/` at commit `b170effb`.
- `[runtime-probed]` — pure-function probe run with `node --experimental-strip-types` against current `src/` (no live model provider, no state/artifact writes).
- `[committed-artifact]` — declared lens present in `docs/reference/scripted-year-baseline.json` (read only; not modified).

No live model provider was invoked. No source, test, config, `lat.md`, prompt, or golden/reference artifact was modified during this renewal.

## Stage map

| Stage | Status | One-line current result |
|---|---|---|
| Stage 1 — Orientation | Works | Daily weather, THI and wind-chill are computed and published to observation. |
| Stage 2 — Heat index | Works | `heatStressIndex` and `heatStressDanger` are live and calibrated to the health band. |
| Stage 3 — Cold index | Works | `coldStressIndex` uses NWS wind chill with a calm-wind floor and live threshold. |
| Stage 4 — Danger flags | Works-with-caveat | Flags fire correctly, but carry no enabling tool (F1) and are duplicated (F2). |
| Stage 5 — Delivery | Partial | Indices reach observation before losses, but only through observation (F1,F4). |
| Stage 6 — Response | Works | Warning-driven shelter/water actions mutate herd state before damage. |
| Stage 7 — Profit | Works | A fixed-seed year rewards early response and punishes ignored thermal warnings. |

## Design docs consulted

`lat.md/livestock-systems.md#Welfare and husbandry`:37 (thermal stress/hazards), `lat.md/weather.md#Daily weather`:7 / `#Forecasts`:13, `lat.md/information-programs.md#Advice and rumours`:9 / `#Sensors and subscriptions`:17, `lat.md/tool-domains.md#Schema fallbacks`:47, `lat.md/tool-catalog.md#Observation and memory`:9; `README.md`.

## File index

- `stage-1-orientation.md` — Stage 1 — Orientation.
- `stage-2-heat-index.md` — Stage 2 — Heat index.
- `stage-3-cold-index.md` — Stage 3 — Cold index.
- `stage-4-danger-flags.md` — Stage 4 — Danger flags.
- `stage-5-delivery.md` — Stage 5 — Delivery.
- `stage-6-response.md` — Stage 6 — Response.
- `stage-7-profit.md` — Stage 7 — Profit.
- `findings-and-fixes.md` — severity-ranked findings, exact file/symbol fixes, and re-verified resolved items.
