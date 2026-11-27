# Stage 2 — Setback

**Verdict: Functional.** The no-spray setback widens continuously with wind speed above 5 m/s, replacing a fixed label number with a physical buffer.

## Design intent

`lat.md/weather#Field weather` states `driftSetbackDistanceM` widens the label buffer by `max(0,windMs−5)×6` metres; the persona expects risk to scale with wind, not a binary flag.

## Traced caller chain

`crop-interventions.ts#applySprayDriftComplaints:265-271` → `driftSetbackDistanceM({baseBufferM: effectData.bufferM ?? CROP_PROTECTION_LABELS[product].bufferM ?? 0, windMs: weather.windMs})` (`weather.ts#driftSetbackDistanceM:1373-1384`) → `bufferM` used in `driftDepositionFactor` and `complaintLikely`-style geometry.

## What works (source-verified / runtime-probed)

- Formula is `baseBufferM + max(0, windMs − 5) × 6`, rounded, with finite/non-negative validation (`weather.ts:1377-1383`).
- `[runtime-probed]` With `baseBufferM = 30`: setback is 30 m at 2 m/s and 72 m at 12 m/s. Seed-1 max wind 11.9 m/s, so the widening branch is reachable in the example year.
- The same computed buffer is used at settlement for every exposed neighbour (`crop-interventions.ts:265-271,294-301`), so it is not advisory.

## What is broken / missing for an AI agent (source-verified)

- The setback is computed only at completion/settlement; `registry-work-order-planting`/`work-order-label-checks` apply the static `CROP_PROTECTION_LABELS.bufferM` at booking, so an agent cannot see the wind-widened setback before committing the spray.
- The 5 m/s knee is in m/s while `application-constraints.ts#DRIFT_MIN_WIND_MPH = 5` is in mph (`application-constraints.ts:20`); two different 5-unit thresholds govern drift without a shared conversion, which can disagree near the boundary.

## How to fix

Publish the computed setback in `get_drift_risk` and in a spray preflight/dry-run result; convert `DRIFT_MIN_WIND_MPH` to m/s (or vice versa) in one canonical constant so label and geometry share a threshold.
