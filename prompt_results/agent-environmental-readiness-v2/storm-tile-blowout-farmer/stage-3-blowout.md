# Stage 3 — Blowout

Question: does a blowout actually reduce drainage capacity?

## Design intent

`lat.md/land-water.md` defines blowout as a real capacity loss.

## What works (source-verified + runtime-probed)

- `applyTileBlowout` (`:555-571`) sets `tileBlowout: true`, cuts `tileCondition` ×0.6 and `waterwayCondition` ×0.7, and returns a repair cost. `effectiveDrainageCoefficientMmPerDay` (`:178`) throttles a blown run to ~15% of capacity.

## What is broken / missing for an AI agent

- **F-04:** the blowout also writes `outletBlocked: false` (`:565`) without a notice, destroying a previously controlled-outlet setting; `waterwayCondition` is degraded and never restored by repair (runtime-confirmed).

## How to fix

Preserve or announce `outletBlocked` and restore `waterwayCondition` on repair.
