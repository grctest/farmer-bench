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

## Enhancement pass

Re-verified from current source (read-only; no bash, tests or model provider executed; runtime not re-probed, seed 42 / current ruleset / "standard diversified farm" / 365 days unchanged):

- WD-01: confirmed at `weather.ts:1609`, `crop-interventions.ts:300`, `crop-operations.ts:994`; the sentence above "every real call site passes max(2000, distance*2)" is over-broad - `bees.ts:241-247` and `observe-views.ts:625-642` pass no `maxDistanceM` and use the 2000 m default. Scope corrected.
- WD-02: booking `dailyWeather` (`field-work.ts:373`) vs settlement `fieldWeather` (`crop-interventions.ts:264-285`); `get_drift_risk` also regional (`registry/community.ts:1833`). Confirmed.
- WD-03: thresholds 0.35 vs 0.25 still split; label still binary. Confirmed.
- WD-04: 5 mph vs 5 m/s pivots still split; `DRIFT_MIN_WIND_MS` defined but unused and the label checks inline the conversion literal (`work-order-label-checks.ts:123`, `:384`). Confirmed.
- WD-05: farm-origin bearing still used for risk; deposition uses field source. Confirmed.
- WD-06: unknown direction still forces alignment 1. Confirmed.
- WD-07: complaint odds formula still differs from the displayed risk decision. Confirmed.
- WD-08: 60° hard cut-off still at `weather.ts:1607`. Confirmed.
- WD-09: `magnitude ?? 0.5 + risk` still at `community.ts:843`. Confirmed.

Could not be re-verified: realised complaint rate versus shown risk, and standing-to-price effects in a played year (no runtime probe). Stage documents were re-read; only `03-deposition.md` carried a demonstrably wrong call-site claim and was corrected - the others were left unchanged.

Queries used this pass: `driftDepositionFactor\(`, `DRIFT_MIN_WIND_MS|MPH_PER_MS|windMphFromMs`, `driftOffTarget|complaintLikely`, `NEIGHBOUR_BEARING_DEG`, `windMph`, `driftGeometryReadout|get_drift_risk`.

Evidence-class summary: source-verified 9 findings; committed-artifact 0; runtime-probed 0; historical 0.
