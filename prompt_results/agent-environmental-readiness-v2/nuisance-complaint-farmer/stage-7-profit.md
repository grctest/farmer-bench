# Stage 7 - Profit: does a fixed-seed year reward good neighbourship?

## What works (source-verified)

- A complaint has a real cost: standing falls (NAV at 400c/point), neighbour trade prices move,
  and the agent can pay a priced mitigation to restore standing
  (`src/farmbench/engine/community.ts`, `src/farmbench/engine/scoring.ts`,
  `src/farmbench/tools/registry/community.ts#respond_to_complaint`).
- Causal complaints come from real operations (spills, erosion, night work, escapes), so the
  standing loss is attributable to farm decisions rather than a coin flip.
- The paired lens for this prompt is registered as a neighbour-standing patch in
  `src/farmbench/runner/lifecycle-drivers-environmental.ts`.

## What is broken or missing

- The economic lever is small: +/-5% on neighbour trades and 400c per point of NAV, so a few
  complaints cost a few thousand cents - unlikely to change a season's profit or a decision.
- The most direct operational consequence (spray cost) is advisory only (Stage 4/6).
- The paired lens patches standing rather than running a whole season of good vs bad
  neighbourship, so the profit claim is not evidenced.
- Complaint magnitudes and dedup make the realized penalty depend on notice bookkeeping rather
  than on the underlying nuisance.

## How to fix

1. Add a paired driver/test: same seed, mitigate complaints vs ignore them; assert terminal NAV
   and cash.
2. Make at least one settled cost (spray, custom work) depend on standing.
3. Widen the standing band or increase the NAV weight so the conduct channel is economically
   meaningful.
