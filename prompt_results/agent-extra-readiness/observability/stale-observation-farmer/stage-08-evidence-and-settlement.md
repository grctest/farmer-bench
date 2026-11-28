# Stage 8 — Evidence and settlement

**Lens audit stage** of the stale-observation-farmer operational loop. Verdict: PASS — freshness is live, observable and correct, with one Low edge case..

## What works
- `--seed 1` probe with a purchased reading produced a pre-expiry warning, a post-expiry stale alert with an enabling tool, and a successful refresh.
- `lat.md/information-programs.md#Information dating` and `lat.md/crops.md#Precision imagery and decision support` describe the dating/noise contract.

## What is broken / missing for an AI agent
- Only the end-of-year `validUntilDay` clamp (stage 03) remains; it was not triggered in the seed 1 run but is visible in source.

## How to fix
- Apply the `addInfoDays` fix in stage 03 if imagery can be ordered late in the year.

## Evidence
- runtime-probed: day-14/day-16 imagery alerts and refresh.
- committed-artifact: `lat.md/information-programs.md#Information dating`, `lat.md/crops.md#Precision imagery and decision support`, `CHANGELOG.md:22` (information freshness pass).

## Stage verdict
PASS — freshness is live, observable and correct, with one Low edge case.
