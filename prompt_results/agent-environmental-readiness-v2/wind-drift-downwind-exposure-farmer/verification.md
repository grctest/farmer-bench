# Verification

What was checked for the wind-drift lens, and what was not.

## Method

- Static inspection of `lat.md/weather.md`, `lat.md/compliance-trade.md`,
  `lat.md/community-welfare.md`, `lat.md/tool-domains.md`,
  `lat.md/tool-catalog.md` and the cited source symbols.
- Repository-wide text search (`grep`) over `src/farmbench` for the drift
  symbols to enumerate every consumer (booking, deposit, complaints,
  observation, bees, crop operations).
- **No code was executed.** Shell execution is forbidden in this run, so no seed
  was played and no test was run.

## What was confirmed

- `driftDepositionFactor` decays with distance unless `maxDistanceM` is raised;
  every real call site passes `max(2000, distance*2)`.
- `spray_field` uses `dailyWeather`; `applySprayDriftComplaints` uses
  `fieldWeather`.
- `DRIFT_RISK_TOLERANCE = 0.35` and `SPRAY_DRIFT_RISK_TOLERANCE = 0.25` coexist.
- `driftComplaintRisk` is continuous in wind speed, direction and distance and
  is capped at 0.9.
- `recordDriftComplaint` persists a standing debit and returns a terms
  multiplier.

## What could not be verified statically

- The realised complaint rate versus shown risk on `--seed 1`.
- Whether standing changes actually alter future sale prices in a played year
  (needs a settlement trace).
- Whether the label gate and the risk decision ever disagree on a real order
  (needs execution).

## Recommended checks before relying on the fixes

1. Assert deposition is strictly decreasing in distance for 100 m … 10 km after
   WD-01.
2. On one seed, log booking wind and complaint wind for every spray and assert
   they match after WD-02.
3. Assert `sprayDriftDecision` returns the same verdict through the label path
   and the community path after WD-03.
