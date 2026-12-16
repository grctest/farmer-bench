# Stage 7 - Profit

## Assessment

- Drift has a real economic cost: standing losses that move terms by up to
  5%, possible crop damage to neighbours and beekeepers, compliance violations,
  and the spray delays from holding. All settle in ordinary state and cash
  paths (source-verified stages 5-6).
- The agent's edge is timing the spray to the wind. The machinery is mostly
  there: continuous deposition drives complaints, the hold/proceed decision is
  wired, and the unit conversion is canonical. The remaining friction is the
  split authority (binary label vs continuous community) and the hidden risk
  number.
- No fixed-seed 365-day run was executed. The prompt's note says the profit
  lens is a soil proxy; the reference seeds are unprofitable
  (`docs/reference/scripted-year-baseline.json`) - committed-artifact.

## Assessment of the edge

Spray timing is live and consequential. Publishing one drift-risk number (from
`driftDepositionFactor`) and using it for both the label and community decisions
would make the persona's trade-off legible.
