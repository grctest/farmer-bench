# Stage 5 — Drift exposure

Does drift actually poison colonies at a bad site?

## Verdict: Fully functional

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `driftDepositionFactor` (`src/farmbench/engine/weather.ts:1586`) |
| Reachable | Yes | `beeDriftExposureFactor` (`bees.ts:241`) in daily system (`bees.ts:1115-1127`) |
| Executed | Yes | During an active spray order |
| Effective | Yes | `spray_drift_health_loss_points` added to colony health (`bees.ts:1253-1258`) |
| Observable | Yes | `driftExposureFactor` persisted (`bees.ts:1434`) |
| Settled | Yes | Health mutation; beekeeper standing hit |
| Repeatable | Yes | Seeded (`apiary` stream, `spray_drift` coordinate) |

## Per-stage trace

- Geometry: `driftDepositionFactor` returns 0 when target is inside the label
  setback, when wind is >60° off bearing, and otherwise
  `directional * distanceDecay * (0.4 + 0.6*windPush)` (`weather.ts:1600-1615`).
- Setback widens with wind: `driftSetbackDistanceM` adds `(windMs-5)*6` m
  (`weather.ts:1619-1630`).
- Hive path: `beeDriftExposureFactor` builds a jittered downwind target from the
  hive standoff and the source field, then multiplies deposition by severity
  (`bees.ts:204-253`).
- Probability gate: `spray_drift_exposure_probability`, once per colony-day,
  skipped when coordinated (`bees.ts:1128-1160`).
- Fallout: `beekeeperFallout` docks 12 standing on uncoordinated bloom spray
  (`apiary-quality.ts:1009-1026`).

## What works

Drift is not cosmetic: it is site-dependent (standoff by placement), weather-
dependent (wind speed/direction), and produces both colony health loss and
standing loss.
