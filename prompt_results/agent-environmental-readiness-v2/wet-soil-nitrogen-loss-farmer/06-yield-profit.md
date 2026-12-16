# Stage 6 - Yield and profit

## Assessment

- N lost to denitrification and leaching leaves the pool that
  `nutrientSufficiency` and crop uptake draw from, so it lowers yield through
  the ordinary sufficiency path and forces replacement fertilizer spend - a real
  profit channel (source-verified through stages 2-5).
- Wet-spring retention is **advisory**: `src/farmbench/engine/nutrient-timing.ts#wetSpringRetention`
  is consumed only by `nutrient-recommendations.ts#fallNitrogenAssessment`
  (a rate recommendation), not by fertilizer settlement (source-verified by
  grep: no engine settlement caller). So the agent's "wet-spring" planning
  input changes advice, not the N actually applied or lost.
- `fallNitrogenOrderCheck` (`src/farmbench/tools/work-order-planning.ts`)
  defaults `springPrecipMm` to 0 when the caller omits it, so the retention
  factor is computed for a bone-dry spring unless the agent supplies a number;
  `wetSpringRetentionFromHistory` exists but has no production caller
  (source-verified).
- No fixed-seed 365-day run was executed. The committed reference year is
  unprofitable on all seeds (`docs/reference/scripted-year-baseline.json`), so
  it cannot demonstrate an N-loss-responsive edge (committed-artifact).

## Assessment of the edge

The edge is real if the agent can (a) see impending loss, and (b) act before
it. Today the loss is over-fast (so it bites hard), but the planning signal is
caller-asserted and the readout is after-the-fact. The most valuable fixes are
the elapsed-time scaling (accuracy) and a state-derived spring-rain input for
retention (decision quality).
