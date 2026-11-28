# Stage 2 — Catalog and probability

**Verdict: Catalogued and reachable in principle; dormant on the audit seed.**

## Design intent

`lat.md/validity.md#Calibration and performance` expects a catalogued dome with magnitude bands and annual probability.

## Traced caller chain

`CALIBRATED_EXTREMES` → `extremeEnabled`/`extremeAnnualProbability` → `heatDomeArmedForYear`.

## What works (evidence)

- [source-verified] `EVENT_MAGNITUDES` and severity table exist.
- [runtime-probed] `extremeAnnualProbability("heat_dome")≈0.1667`; `heatDomeArmedForYear("1",0,[])=false`.

## What is broken or missing for an AI agent (evidence)

- [runtime-probed] Seed 1 does not roll the dome, and weather never reaches the trigger temperature regardless.

## How to fix

- Expose a fixed-seed scenario/arming tool that injects the dome; assert an armed year and a fired event.
