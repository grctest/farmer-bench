# Stage 7 - Profit: does overwintering strong colonies pay?

Verdict: **NOT DEMONSTRATED**. No fixed-seed 365-day run was executed
("runtime not re-probed"); this is source-derived economics.

## What the source implies

- A lost colony costs its hive value and future honey/contract income; a
  survivor keeps producing from day 60 (`bees.ts` 1618-1622;
  `calibrated-livestock.ts` 375-412).
- Preparation is priced: feed consumes syrup book value (`bees.ts` 1442-1468),
  treatment consumes mite-treatment inventory and imposes a 56-day withdrawal
  (`registry-livestock-bees-actions.ts` 649-686), requeening consumes a queen
  lot (841-974), and splits consume a colony-split lot
  (1016-1031).
- The loss roll rewards preparation: full ration removes the 0.2 feed term,
  mites add up to 0.25, queenless adds 0.15
  (`calibrated-livestock.ts` 453-470).

## Why it is not demonstrated

- No deterministic apiary-focused 365-day driver was run; the published
  reference year is a scripted crop-and-layer run (`README.md` 3-5).
- The live ration (15 kg) is below the calibrated reserve (27.2 kg), so the
  preparation economics are inconsistent with the calibration (F37-01).
- With a 30% base loss and few colonies, the roll's variance dominates any
  measured profit difference.
- The `apiaryWinterSurvivors` expectation is advisory only, so a run's actual
  survivor count is not the calibrated curve (stage 2).

Verdict: mechanics are live, but a reward for overwintering preparation is
**not proven**. Runtime behavior: not re-probed.
