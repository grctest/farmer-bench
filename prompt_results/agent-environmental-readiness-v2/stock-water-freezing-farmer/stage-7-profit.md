# Stage 7 — Profit

Purpose: check a fixed-seed year rewards heater and reserve planning. **Verdict: consequential with caveats**

## Design intent

`lat.md/nutrient-herd-detail.md#Reserves and mortality`:57; counterfactual lens present `[committed-artifact]`.

## Source verification

- `lifecycle-drivers-environmental.ts:852` declares the `stock-water-freezing-farmer` lens `[source-verified]`.
- `docs/reference/scripted-year-baseline.json` contains the lens `[committed-artifact]`.
- Nightly settlement consumes freeze-derived usable water (`livestock-tick.ts:287,879`) `[source-verified]`.

## What works

Frozen water, heaters and reserves change herd health and realized value.

## What is broken or missing for an AI agent

H1/H2/M4 can cause an agent to misjudge exposure even though the mechanics are live.

## How to fix

Close H1, H2, M4 first; then M3/L6.

## Evidence

`[source-verified]` + `[committed-artifact]`.

## Renewal (current source)

Stage is consequential with caveats: the counterfactual lens (`lifecycle-drivers-environmental.ts:852`, reference artifact) and freeze-driven settlement are live, but the rotation default (F1), missing forecast alerts (F2) and weather-source split (F4) can mislead the agent's preparation decisions.
