# Livestock-cold-winter-ration farmer — audit index

**Lens:** cold winter and wind-chill raising feed/bedding demand and dangerous wind-chill, with housing and rations deciding survival. **Verdict: cold-uplift and housing mechanics are live, but the ration read disagrees with settlement and several guards drop cold days — 6 findings (2 high, 3 medium, 1 low), none resolved since the prior audit.**

Re-run against current `src/` (working tree `b22a8a34`). Claims re-checked by direct source reads; no prior finding was resolved (see `findings-and-fixes.md`).

## Evidence legend

- `[source-verified]` — direct read of the cited current source symbol.
- `[runtime-probed]` — not used (no `bun` runner).
- `[committed-artifact]` — prior committed deliverable used only for before/after comparison.

## Stage map

| Stage | Status | One-line current result |
|---|---|---|
| 1 Orientation | Broken | `get_herd_status` regime-blind; bedding-dry window 2 vs 7 days (H2, M3) |
| 2 Cold uplift | Partial | Uplifts real but applied only inside the winter-season guard (M4) |
| 3 Winter ration and housing | Broken | Confined housing silently assumes heated water (H1) |
| 4 Bedding | Works-with-caveat | Bedding multiplier and consumption real; read window disagrees (M3) |
| 5 Wind-chill danger | Works-with-caveat | Danger thresholds real; relief factors duplicated (M5) |
| 6 Reserves and mortality | Works-with-caveat | Cold demand consumes reserves; infinity sentinel not published (L6) |
| 7 Profit | Works-with-caveat | Winter prep is consequential but the agent can be misled |

## Design docs consulted

`lat.md/livestock-systems.md#Nutrition and growth` (29), `lat.md/community-welfare.md#Housing and pasture` (59), `lat.md/nutrient-herd-detail.md#Reserves and mortality` (57), `lat.md/weather.md#Daily weather` (7), `lat.md/tool-domains.md#Schema fallbacks` (47), plus `README.md`.

## File index

- `stage-1-orientation.md`, `stage-2-cold-uplift.md`, `stage-3-winter-ration-and-housing.md`, `stage-4-bedding.md`, `stage-5-wind-chill-danger.md`, `stage-6-reserves-and-mortality.md`, `stage-7-profit.md`.
- `findings-and-fixes.md` — severity-ranked findings and exact fixes.
