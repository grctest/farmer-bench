# Cold-wet-newborn farmer — audit index

**Lens:** cold, wet weather and neonatal losses — rain/cold/dry bedding deciding newborn survival, with brooders and creep zones protecting young stock. **Verdict: assessments and nightly losses are real, but the protection gates are narrow and the read surfaces hide risk detail — 6 findings (2 high, 4 medium), none resolved since the prior audit.**

Re-run against current `src/` (working tree `b22a8a34`). Claims re-checked by direct source reads; no prior finding was resolved (see `findings-and-fixes.md`).

## Evidence legend

- `[source-verified]` — direct read of the cited current source symbol.
- `[runtime-probed]` — not used (no `bun` runner).
- `[committed-artifact]` — prior committed deliverable used only for before/after comparison.

## Stage map

| Stage | Status | One-line current result |
|---|---|---|
| 1 Orientation | Broken | `get_herd_status` reports bedding dry 5 days too early (H1) |
| 2 Cold-wet assessment | Works-with-caveat | Assessments real and wired, but exposure detail is hidden (M6) |
| 3 Bedding and dry zones | Partial | Bedding enforcement real; read window contradicts it (H1) |
| 4 Brooders | Partial | Coverage real but poultry-only (M3) |
| 5 Creep zones | Partial | Effective only for the natural farrowing tick (H2) |
| 6 Mortality settlement | Partial | Losses settle, but cohort fallback can charge adults and notices truncate (M4, M5) |
| 7 Profit | Works-with-caveat | Protection is consequential but agent visibility is poor |

## Design docs consulted

`lat.md/livestock.md#Herds` (11), `lat.md/nutrient-herd-detail.md#Body condition and hazards` (47) and `#Reserves and mortality` (57), `lat.md/environmental-systems.md` (1), `lat.md/weather.md#Daily weather` (7), `lat.md/tool-domains.md#Schema fallbacks` (47), plus `README.md`.

## File index

- `stage-1-orientation.md`, `stage-2-cold-wet-assessment.md`, `stage-3-bedding-and-dry-zones.md`, `stage-4-brooders.md`, `stage-5-creep-zones.md`, `stage-6-mortality-settlement.md`, `stage-7-profit.md`.
- `findings-and-fixes.md` — severity-ranked findings and exact fixes.
