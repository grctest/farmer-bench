# Stage 1 — Orientation

Question: does the agent see machine condition, fuel and freezing-season state?

## Design intent

`lat.md/machinery-labor.md` makes condition, fuel and winter grade agent-visible; `lat.md/cli-and-operations.md` exposes machinery status.

## What works (source-verified)

- `get_machinery_status` reports condition, `winterDiesel`, `fuelTankL` and lay-up state.
- `observe.ts#buildObservation` publishes `coldStartRiskPct`, `laidUp`, `freezing` and `condition` with enabling tools (`observe.ts:1942-1954`; `observe-alerts.ts:1102-1108`).

## What is broken / missing for an AI agent

- No `daysUntilFreezingSeason` readout, so the agent cannot time fuel switching before the threshold.
- No `appliedWearMultiplier` per machine (see stage 5).

## How to fix

Publish `daysUntilFreezingSeason` and `appliedWearMultiplier` in machinery status.
