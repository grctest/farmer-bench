# Hive-siting environmental hazards farmer — agent readiness (renewed analysis, 2026-11-30 current-source trace)

Verdict: **water-point hazard, site-dependent drift and hazard clearing on reposition are resolved. 4 findings remain (1 High, 2 Medium, 1 Low): no 365-day siting profit lens, stale `siteKind` on `manage_bees place`, neighbour proximity only on sprayer route, siting factors missing from quality tool.**

Scope: stock routes, water points, sprayer traffic and sensitive neighbours decide apiary siting and drift exposure. The agent runs a honey-only operation over a fixed-seed 365-day year through public tools; crops, cattle, poultry and greenhouses are out of scope. No live model provider was invoked.

Evidence key: **[S]** source-verified (direct read of current source); **[R]** runtime-probed (read-only Node TS-strip probe of pure functions); **[C]** committed-artifact (checked-in reference/catalog artifact).

## Design intent (docs read this pass)

- `lat.md/weather.md` — field weather, drift setback/deposition, work windows; `lat.md/community-welfare.md#Community standing` — nearest sensitive neighbour and drift complaints; `lat.md/compliance-trade.md` — spray label/setback rules.
- `lat.md/enterprise-economics.md#Apiary quality` — honey grading and buyer channels; `lat.md/simulation.md`, `lat.md/public-api.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — phase clock and public tool surface.
- `README.md` — published 365-day baseline is a deterministic regression driver, not an agent evaluation.

## Stage index

| # | Stage | Verdict | Doc |
|---|-------|---------|-----|
| 1 | Orientation | Partial (`F41-04`) | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Siting score | Works with calibration gap (`F41-03`) | [stage-2-siting-score.md](stage-2-siting-score.md) |
| 3 | Water and neighbours | Partial (`F41-03`) | [stage-3-water-and-neighbours.md](stage-3-water-and-neighbours.md) |
| 4 | Placement and relocation | Broken on placement (`F41-02`) | [stage-4-placement-and-relocation.md](stage-4-placement-and-relocation.md) |
| 5 | Drift exposure | Works | [stage-5-drift-exposure.md](stage-5-drift-exposure.md) |
| 6 | Honey impact | Works | [stage-6-honey-impact.md](stage-6-honey-impact.md) |
| 7 | Profit | Unproven (`F41-01`) | [stage-7-profit.md](stage-7-profit.md) |

## Headline findings

1. **High `F41-01`** — the published hive counterfactual is a 1-day honey-lot grade proxy, not a 365-day hazard-aware season.
2. **Medium `F41-02`** — `manage_bees place` does not stamp `siteKind`, so a stale safe seam can survive placement; reposition is fixed.
3. **Medium `F41-03`** — neighbour proximity is only applied to sprayer-route hazard, not stock/water hazards.

Full severity-ranked list and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).

## Now fixed / no longer reproducing this pass

- **Water-point hazard is represented** — `SITING_WATER_HAZARD` is a first-class code at `src/farmbench/engine/apiary-quality.ts:694-703`; the old "water not modelled" claim is removed.
- **Drift is weather- and site-dependent** — `weather.ts#driftDepositionFactor:1354` plus `bees.ts:1005-1019` scale drift probability by the chosen site's `driftExposureFactor`.
- **Drift actually poisons colonies** — `bees.ts:1026-1055` applies `spray_drift_health_loss_points` and beekeeper fallout.
- **Relocation path fixed** — `manageBeesReposition` now stamps `siteKind: site` (`tools/livestock/registry-livestock-bees-actions.ts:1140`); the "hazard survives relocation" claim is removed for that path.
