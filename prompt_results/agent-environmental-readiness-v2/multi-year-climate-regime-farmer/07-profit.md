# Stage 7 - Profit

## Assessment

- A regime shifts rain, temperature, ET, solar and GDD for the whole year, so crop choice, planting date, insurance and water decisions all have different expected value per regime. That is genuinely consequential
  (source-verified stages 2-6).
- The agent's edge is anticipating the regime. It currently sees the current year's label only; the sequence generator (with suppression) is not exposed, and heat/cool suppression is incomplete, so anticipation is weak.
- No fixed-seed 365-day run was executed. The prompt's note says no planning tool exists and the reference lens is not regime-specific; the reference seeds are unprofitable
  (`docs/reference/scripted-year-baseline.json`) - committed-artifact.

## Assessment of the edge

Regime persistence is live and priced; the agent just cannot see it. An outlook tool plus correct heat/cool whiplash handling would unlock the persona.
