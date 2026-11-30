# drought-pasture-failure livestock farmer — audit index (renewed analysis, 2026-11-30 current-source trace)

**Lens:** Declared drought raises per-head water demand while withering pasture; grazing, reserves and forage aid decide survival.

**Verdict:** Renewed 2026-11-30: drought authority is unified in live paths, the factor is published and the counterfactual is present. **4 findings remain (2 Medium, 2 Low)**: regime-only `get_herd_status`, multiplier-blind water notice, unstructured aid validation errors, no realized mortality readout.

Renewed 2026-11-30 by current-source trace. Findings were re-checked against current `src/` and only those still reproducing are listed as open; closed items are recorded in `findings-and-fixes.md`.

## Evidence legend

- `[source-verified]` — direct read of the cited symbol in current `src/` at commit `b170effb`.
- `[runtime-probed]` — pure-function probe run with `node --experimental-strip-types` against current `src/` (no live model provider, no state/artifact writes).
- `[committed-artifact]` — declared lens present in `docs/reference/scripted-year-baseline.json` (read only; not modified).

No live model provider was invoked. No source, test, config, `lat.md`, prompt, or golden/reference artifact was modified during this renewal.

## Stage map

| Stage | Status | One-line current result |
|---|---|---|
| Stage 1 — Orientation | Partial | Drought flag and factor are published, but one read tool uses the wrong authority (F1). |
| Stage 2 — Drought declaration | Works | Event flag is wired into herd creation via the unified helper. |
| Stage 3 — Water demand | Partial | The 1.5x multiplier is applied to sufficiency but not to the shortfall notice (F2). |
| Stage 4 — Pasture failure | Works | Growing season and paddock growth are live and drought-discounted. |
| Stage 5 — Feed reserves | Works-with-caveat | Cover days and mortality settle, but losses are not attributed in observation (F4). |
| Stage 6 — Forage disaster aid | Works-with-caveat | Eligibility and payout are real; validation hides field reasons (F3). |
| Stage 7 — Profit | Works | A fixed-seed year rewards preparation and aid through survival and settled cash. |

## Design docs consulted

`lat.md/events-markets.md#Events`:25; `lat.md/land-water.md#Water operations`:87; `lat.md/compliance-trade.md#Compliance filings`:9 (disaster aid); `lat.md/nutrient-herd-detail.md#Reserves and mortality`:57; `lat.md/tool-domains.md#Schema fallbacks`:47, `lat.md/tool-catalog.md#Field and animals`:17; `README.md`.

## File index

- `stage-1-orientation.md` — Stage 1 — Orientation.
- `stage-2-drought-declaration.md` — Stage 2 — Drought declaration.
- `stage-3-water-demand.md` — Stage 3 — Water demand.
- `stage-4-pasture-failure.md` — Stage 4 — Pasture failure.
- `stage-5-feed-reserves.md` — Stage 5 — Feed reserves.
- `stage-6-forage-disaster-aid.md` — Stage 6 — Forage disaster aid.
- `stage-7-profit.md` — Stage 7 — Profit.
- `findings-and-fixes.md` — severity-ranked findings, exact file/symbol fixes, and re-verified resolved items.
