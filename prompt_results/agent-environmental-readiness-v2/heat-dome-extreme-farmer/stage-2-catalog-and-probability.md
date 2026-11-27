# Stage 2 — Catalog and probability

**Verdict: Catalog and magnitude band are defined and reachable in principle, but the seeded arm is realized only on seed 3.** Probability and severity tables are consistent; no public tool lets the agent choose a dome year.

## Design intent

`lat.md/events-markets#Events` says the catalog is the probability authority; `lat.md/events-markets#Event magnitude and breadth` defines bounded bands; the persona expects a stated annual probability.

## Traced caller chain

`CALIBRATED_EXTREMES` entry `heat_dome` (`calibrated-weather.ts:313-321`) → `extremeAnnualProbability` (`:360-368`, midpoint of 6–6 → 1/6 ≈ 0.1667) → `DEFAULT_ENABLED_EXTREME_PACK` (`:371-372`) → `extremeEnabled` (`:375-380`) → `heatDomeArmedForYear` (`events.ts:184-194`) → `EVENT_MAGNITUDES.heat_dome = {low:0.7, high:1.3}` (`events-breadth.ts:20`) → `eventMagnitude` (`:56-67`, midpoint 1.0, ceiling 1.5).

## What works (source-verified)

- Return interval `{min:6,max:6}` yields probability 1/6 (`calibrated-weather.ts:313-321,360-368`); the catalog `events.json` also lists `heat_dome` at 0.1667 and 24 duration ticks.
- `extremeEnabled` gates every calibrated extreme, and the default pack enables all of them (`calibrated-weather.ts:371-380`).
- `[runtime-probed]` `heatDomeArmedForYear` returns false for seeds `"1"`/`"2"`, true for seed `"3"`; `extremeAnnualProbability('heat_dome') = 0.166666...`.

## What is broken / missing for an AI agent (source-verified)

- `enabledExtremePack` is persisted run-config/climate state (`weather.ts:123-128`); there is no public tool to enable or arm a dome for the audit seed, so the persona cannot choose the scenario it is meant to plan around.
- `extremeSeverityMidpoint('heat_dome', 'cornPollinationLossPerDay')` (`calibrated-weather.ts:383-395`) is a pure helper with no production crop caller (source scan), so the published severity band is not a realized magnitude.
- `eventMagnitude` (midpoint 1.0) is used for stock-out/event-loss summaries, not crop stress (`events-breadth.ts:56-67`).

## How to fix

Expose a `manage_extremes` / `arm_heat_dome` tool that sets `enabledExtremePack` and an annual probability/scenario on the opening state, and publish the interval, magnitude and severity midpoint in observation. Wire the severity band into the crop impact path (Stage 4).
