# Stage 8 — Evidence and settlement

**Lens audit stage** of the fidelity-level-farmer operational loop. Verdict: PASS — fidelity perturbation is live, observable and view-only..

## What works
- `--seed 1` four-level probe: full identical reference; noisy changed values only; delayed hid current-day postings/events and kept notices strictly before runDay; missing kept counts consistent with removed arrays.
- `lat.md/providers.md#Fidelity and perturbation` and `lat.md/tools.md#Observations` describe the view-only contract.

## What is broken / missing for an AI agent
- Two Low structural risks remain (delayed notice year check, generic read-data counts); neither was observed on the seed 1 run.

## How to fix
- Apply the two Low fixes in stages 05–06 if those edge cases are reachable; no state-path change needed.

## Evidence
- runtime-probed: four-level comparison on the seed 1 day-360 observation.
- committed-artifact: `lat.md/providers.md#Fidelity and perturbation`, `CHANGELOG.md:22` (observation remediation pass).

## Stage verdict
PASS — fidelity perturbation is live, observable and view-only.
