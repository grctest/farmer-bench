# Stage 6 — Planning response

**Verdict: Regime affects yield physics, but no agent-facing plan connects crop choice to regime.**

## Design intent

The persona expects the agent to choose crops and planting dates from the regime and see it in yield.

## What works

- [source-verified] The regime changes realized weather and thermal time (`weather.ts:1547+`, `agronomy.ts:862-866`), so a careful planting decision does change yield through the same physics the regime drives.

## What is broken or missing for the agent

- [source-verified] Nothing in `get_climate` (`advanced-systems.ts:1948+`) or `buildObservation` (`observe-views.ts:2160+`) recommends a crop or planting date from `growing_season_shift_days` / `precipitation_multiplier` (L8). The agent must infer the plan from raw numbers.

## How to fix

- Extend `climateTool` to return a bounded planning sketch (crop suitability band, suggested planting-day shift) computed from the catalog definition, with an enabling tool for `plant_field`.

## Renewal (current source)

Stage is functionally physical but not agent-facing: the regime changes weather and thermal time, so planting choices do affect yield, yet neither `get_climate` nor `buildObservation` recommends a crop/date from the catalog definition (F3). The regime-blind `weatherYearFor` has no caller (F1).
