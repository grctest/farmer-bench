# Stage 5 - Profit

Does a fixed-seed season show a real cost of heavy grazing versus rest plus drench, with
withdrawal respected at sale?

**Verdict: REAL COST AND WITHDRAWAL REACHABLE; NO PAIRED LENS; REST ARM IS WEAK.**

## Mechanism

On the same seed, a paddock grazed repeatedly accumulates 0.05 load per graze day (capped
at 1). The assigned herd then pays
(`src/farmbench/engine/livestock-tick.ts`, lines 840-947):

- up to 25% lower intake (`intakeFactor = 1 - 0.25 * load`), which lowers gain and yield;
- up to 0.3 health/day;
- up to 0.0001 mortality share per load point;
- a realized-loss cents notice.

So heavy grazing has a real economic cost. Resting, however, only relieves it once: the
nightly rest clock does not decay load (GRL-01), so the "rest plus drench" arm cannot
actually lower load after the first week. Drench costs 1,500 cents and raises health by
`efficacy * 2` but does not touch the paddock load (GRL-06).

Withdrawal is respected: drench records a 48-tick (registry) or product-default (herd-work)
withdrawal and sale paths check `checkLivestockSaleAllowed`. The registry drench sells
`withdrawalTicks: 48` in its data, while herd-work uses the product rule (56+), a
consistency gap worth noting.

## Why it is not measurable out of the box

There is no paired lens that runs one seed with heavy continuous grazing and another with
rotation plus drench, publishing load, health and value deltas. Because the rest arm is
broken, a fair comparison is impossible today anyway. This is GRL-07.

## Caveats

- The exact cash delta depends on species, head, paddock load, market day and treatment
  timing and is **not re-probed**.
- At load 1 the marginal cost is bounded (intake 0.75), so the load cap limits the downside
  rather than making heavy grazing catastrophic.

## References

- `lat.md/environmental-systems.md`, `lat.md/scoring.md`.
