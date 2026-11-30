# Stage 7 — Profit

Question: does a fixed-seed 365-day year reward weather-aware aeration?

## Design intent

`lat.md/validity.md` defines priced counterfactual evidence for a stewardship seam.

## What works (source-verified + committed-artifact)

- `runner/lifecycle-drivers-environmental.ts:1028-1034` registers a `lotLens('ambient-humidity-aeration-farmer', 'grain lot storage value', … 'US No. 1' vs 'sample', ['aerated','humid'])`, so a storage-value delta is published.

## What is broken / missing for an AI agent

- **Medium finding:** the lens is a state-transform proxy; it does not drive weather, humidity, aeration calls, fuel or dockage through a season. The shipped `scripted_farm_year` driver never aerates, and `docs/reference/scripted-year-baseline.json` shows all seeds unprofitable, so there is no evidence that weather-aware aeration pays in a real year.

## How to fix

Add a driver that aerates wet lots via `storageAirForDay` under fixed-seed humid weather and compares NAV/cash to a no-aeration control; publish as separate evidence.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Season reward unproven: no paired aeration lens (Medium). Open lens-level caveats: Medium No full-season aeration profitability evidence (see findings-and-fixes.md).
