# Stage 7 - Profit

## Assessment

- The economics are real: uncoordinated bloom spray costs colony health, honey, 12 standing points, a 25% fee dock and up to 12% crop yield; notifying is free and prevents the bee-side damage. Everything settles in herd/ledger paths (source-verified stages 2-6).
- The agent's edge is coordination, and the current implementation makes it trivially cheap (free notice) - good for the agent, but it means the "coordination skill" is a single no-cost call rather than a real trade-off. The flat yield hazard also means the agent cannot reduce the crop-side loss by choosing a less toxic product or better timing.
- No fixed-seed 365-day run was executed. The prompt note says the profitable coordination lens is resolved; reference seeds are unprofitable (`docs/reference/scripted-year-baseline.json`) - committed-artifact.

## Assessment of the edge

The loop is live and consequential. Making the notice conditional (timing, product, named hives) and the yield hazard graded would turn coordination into an actual decision.
