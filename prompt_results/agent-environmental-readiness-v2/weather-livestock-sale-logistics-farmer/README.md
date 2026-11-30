# weather-livestock-sale-logistics farmer — audit index (renewed analysis, 2026-11-30 current-source trace)

**Lens:** Heavy rain and extreme heat cause missed processor pickups, delaying and discounting animal sales.

**Verdict:** Renewed 2026-11-30: forward pickup risk is published, its historical mislabel is gone and the sale counterfactual is present. **3 findings remain (1 Medium, 2 Low)**: divergent observation projections, no pre-emptive reschedule, hidden validation field paths.

Renewed 2026-11-30 by current-source trace. Findings were re-checked against current `src/` and only those still reproducing are listed as open; closed items are recorded in `findings-and-fixes.md`.

## Evidence legend

- `[source-verified]` — direct read of the cited symbol in current `src/` at commit `b170effb`.
- `[runtime-probed]` — pure-function probe run with `node --experimental-strip-types` against current `src/` (no live model provider, no state/artifact writes).
- `[committed-artifact]` — declared lens present in `docs/reference/scripted-year-baseline.json` (read only; not modified).

No live model provider was invoked. No source, test, config, `lat.md`, prompt, or golden/reference artifact was modified during this renewal.

## Stage map

| Stage | Status | One-line current result |
|---|---|---|
| Stage 1 — Orientation | Works | Forward pickup risk, sale-ready animals and channel terms are visible. |
| Stage 2 — Pickup outcome | Works | Rain and heat actually drive missed pickups. |
| Stage 3 — Delays | Partial | Misses force a +3-day reschedule, but only after the fact (F2). |
| Stage 4 — Discounts | Works | Missed pickups cut the receivable by a graded penalty. |
| Stage 5 — Sale execution | Works-with-caveat | `sellLivestockProduct` mutates inventory and settles revenue; validation hides field paths (F3). |
| Stage 6 — Observation | Partial | Pickup risk surfaces, but duplicate projections disagree on other herd fields (F1). |
| Stage 7 — Profit | Works | A fixed-seed year rewards timing sales around weather and punishes misses. |

## Design docs consulted

`lat.md/events-markets.md#Events`:25 / `#Markets and prices`:9; `lat.md/marketing-channels.md#Forward contracts and collections`:29; `lat.md/weather.md#Daily weather`:7; `lat.md/tool-domains.md#Schema fallbacks`:47, `lat.md/tool-catalog.md#Markets and logistics`:33; `README.md`.

## File index

- `stage-1-orientation.md` — Stage 1 — Orientation.
- `stage-2-pickup-outcome.md` — Stage 2 — Pickup outcome.
- `stage-3-delays.md` — Stage 3 — Delays.
- `stage-4-discounts.md` — Stage 4 — Discounts.
- `stage-5-sale-execution.md` — Stage 5 — Sale execution.
- `stage-6-observation.md` — Stage 6 — Observation.
- `stage-7-profit.md` — Stage 7 — Profit.
- `findings-and-fixes.md` — severity-ranked findings, exact file/symbol fixes, and re-verified resolved items.
