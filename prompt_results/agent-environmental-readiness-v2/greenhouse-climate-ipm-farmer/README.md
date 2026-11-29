# Audit: greenhouse-climate-ipm farmer — audit index (re-run against current source)

**Lens:** Protected-structure vent/heat/closed modes integrating outside weather into humidity, disease pressure, beneficial releases and nightly energy cash.

**Verdict:** Loop works end to end: modes mutate state and charge energy on the shared Night pass, outside RH is blended, scouting is seeded-noisy, beneficials suppress disease and heat nights reach crop quality. 5 open findings (2 medium, 3 low); none of the five prior findings were fixed.

Re-run against current `src/` and `lat.md` at working tree `b170effb`. Every file in this folder was fully rewritten; stale prior content was replaced. Every claimed gap was re-checked and only gaps that still reproduce are listed as open; items that no longer reproduce are in the resolved table of `findings-and-fixes.md`.

## Evidence legend

- `[source-verified]` — direct read of the cited symbol in current `src/` at working tree `b170effb`.
- `[runtime-probed]` — pure-function probe with `node --experimental-strip-types` against current `src/` (no live model provider, no state writes).
- `[committed-artifact]` — design intent read from `lat.md/*.md` (non-test) and root `README.md`, both read only.

No live model provider was invoked. No source, test, config, `lat.md`, prompt, or golden/reference artifact was modified.

## Stage map

| Stage | Status | One-line current result |
|---|---|---|
| Stage 1 — Orientation | Partial | Mode/humidity/fault/energy are readable, but settlement risk and fault odds are not. |
| Stage 2 — Mode changes | Partial | Modes mutate state and charge energy, but a cash shortfall makes the charge free and silent. |
| Stage 3 — Night integration | Works | Outside RH blends into the cover and can cross the 78% mould threshold; humidity is persisted. |
| Stage 4 — Scouting and release | Partial | Seeded noisy cards, capped beneficials and high-count alerts are live; scouting can be free. |
| Stage 5 — Heat carry | Works | Warm degree-hours and heat nights reach crop quality at settlement; forged inputs cannot enter. |

## Design docs consulted

`lat.md/crops.md#Greenhouse climate and IPM`, `lat.md/weather.md#Daily weather`/`#Field weather`, `lat.md/precision-agronomy.md#Beneficial insects`, `lat.md/crops.md#Crop development`, `lat.md/tool-catalog.md#Crop and animal expansion`, `lat.md/machinery-labor.md`, plus root `README.md`. [committed-artifact]

## File index

- `stage-1-orientation.md` — Stage 1 — Orientation.
- `stage-2-mode-changes.md` — Stage 2 — Mode changes.
- `stage-3-night-integration.md` — Stage 3 — Night integration.
- `stage-4-scouting-and-release.md` — Stage 4 — Scouting and release.
- `stage-5-heat-carry.md` — Stage 5 — Heat carry.
- `findings-and-fixes.md` — severity-ranked open findings, exact file/symbol fixes, and re-verified resolved items.

## Bottom line

- **Works:** all five stages live; weather blend, mould threshold, beneficial suppression, seeded controller fault/service loop and nightly energy are real.
- **Broken/missing:** energy and scout fail open on a cash shortfall; status understates settlement disease risk; prerequisites and fault risk are not disclosed; no paired-lens evidence.
- **Resolved since prior run:** none — all five prior findings still reproduce.
