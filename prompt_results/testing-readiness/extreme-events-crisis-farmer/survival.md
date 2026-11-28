# Survival

Checks whether a fixed seed with extremes can end solvent with appropriate mitigation, and whether response quality changes outcomes.

## Documented intent
- `lat.md/scoring.md`, `lat.md/validity.md`: risk-first driver bands and survivability.

## Current source / artifact
- Reference seeds 1–3 are all `profitable:false`; no crisis/stress-pack driver band is published. `[committed-artifact]` (`docs/reference/scripted-year-baseline.json`).
- Extreme packs and campaigns are stageable via `runConfig.activeDisasterCampaign` / scenario library. `[source-verified]`.
- No full armed-campaign fixed-seed season was executed in this provider-free pass. `[source-verified]`.

## Finding
- **EF-7 (still open, Low):** solvency/profitability under extremes remains unproven by an artifact; do not disable packs or rewrite scoring. `[committed-artifact]`.

## Verdict
Stageable: **pass**. Published survivability band: **absent**.
