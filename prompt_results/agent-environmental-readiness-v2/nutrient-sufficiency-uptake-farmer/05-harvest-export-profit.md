# Stage 5 - Harvest export and profit

## Assessment

- Harvest settlement (`src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest`)
  removes nutrients at harvest, capped by the available soil pool, and returns
  residues to the organic pools - so over-application is not free and depletion
  is real (source-verified).
- Applied fertilizer is a real cash cost through the scheduler's ledger posting,
  while the yield benefit flows through sufficiency and the beta uptake path:
  the profit calculus (marginal N vs marginal yield) is live.
- A paired physiology lens exists in the counterfactual set (prompt note,
  resolved M-3), so the mechanics are exercised by the environmental harness.
- No fixed-seed 365-day run was executed for this audit. The reference seeds
  are unprofitable (`docs/reference/scripted-year-baseline.json`)
  (committed-artifact).

## Assessment of the edge

The physiology is consequential. The remaining Medium-High defect (urea rain
before incorporation) systematically over-credits unincorporated urea - the
cheapest, most common N form - which flatters the agent's N efficiency and can
hide a real loss after a storm. The cell-path N creation is a smaller but
structural conservatism break. Fixing both makes the sufficiency signal
trustworthy.
