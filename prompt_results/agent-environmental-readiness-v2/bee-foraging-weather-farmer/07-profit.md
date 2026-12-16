# Stage 7 - Profit

## Assessment

- Weather-gated foraging is economically real: fewer flyable days mean less honey, feed costs to keep colonies alive, and lower pollination service. Siting, feeding, harvest and sale are all priced actions in the herd/ledger paths (source-verified stages 2-6).
- The agent's edge is to place hives near bloom, feed during dearth, and harvest on schedule. The mechanics support it, and the forage index includes rain/wind/temperature honestly.
- No fixed-seed 365-day run was executed. The prompt's note says the foraging counterfactual is present; reference seeds are unprofitable (`docs/reference/scripted-year-baseline.json`) - committed-artifact.

## Assessment of the edge

The weather gate is live and consequential. Two weather curves (forageIndex vs forageWeatherFactor) and the dead pollination helper are the main integrity issues.
