# Stage 7 - Profit

## Assessment (source-verified and committed-artifact; no run executed)

- **Where the window touches money.** The gate delays spray and harvest and
  closes outdoor work. Delayed spray loses efficacy against growing pest
  pressure and delayed harvest loses grade/moisture, so a closed window can cost
  yield indirectly. Smoke also curtails bee forage and taints honey through the
  same cached index (`apiary-quality.ts:61-89`, `bees.ts:1122-1126`). There is
  no direct crop-yield effect of smoke or lightning in the engine.
- **The signal is thin.** Smoke is a uniform draw (`work-windows.ts:105`) and
  lightning is a single Bernoulli (`:106-113`), so an agent cannot forecast a
  closure; it can only react. The edge the persona describes - planning around
  the window - does not exist beyond today's cached day (old L1).
- **The gate leaks.** Queued, active and newly activated work is not held by
  the window (H1), so an agent that ignores closures pays little. Lightning
  also carries no priced safety consequence (M4), so the "crew safety" cost is
  not in the economy at all.
- **The reference year is not a profit demonstration.** In
  `docs/reference/scripted-year-baseline.json:14-45`, seeds 1-3 all complete
  unprofitable (`profitCents` -16.6M to -27.5M) and harvest **zero** crop lots
  (`harvestedCropLots: 0`). The work window may contribute to skipped harvest
  (`scripted-day-loop.ts:456-464` tolerates `SMOKE_RESTRICTED` and
  `LIGHTNING_WINDOW`), but the baseline cannot attribute the loss to it.
- **The lens does not measure the mechanism.**
  `lifecycle-drivers-environmental.ts:873-879` defines the work-window lens as
  `cropLens(..., 160, 70)`, which only patches crop-stand yield
  (`:529-543`); it is identical to the spray-stop lens (`:1074-1080`) and its
  careful arm is shared with nine other lenses in the baseline
  (`docs/reference/scripted-year-baseline.json:556-564`). The `pass: true`
  delta (1,440,000 cents) therefore says nothing about smoke, lightning or
  trafficability.
- No fixed-seed 365-day season was executed in this audit, so no runtime
  profitability claim is made.

## Assessment of the edge

The gate is real but the *signal* and the *consequence* are both weak: random
closure timing, no priced hazard, and a bypass outside the creation/resume
paths. A smoke model tied to drought/wind/fire, a multi-day outlook and a
priced lightning hazard would turn the work-window decision into a genuine
planning problem instead of a daily coin flip.
