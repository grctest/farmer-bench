# Stage 7 - Determinism

Question: rerun with the same seed; is seeded noise reproducible and does the same hammer settle twice?

## What works

- The noise draw is a pure function of `(seed, 'machinery.auction', day, rngPhaseCoordinate(yearIndex,'auction','machine',machineId), 0)` through the shared `uniform` helper (`src/farmbench/engine/machinery.ts:2078-2098`). Same seed, year, day and machine id -> same draw, same `noisePct`, same hammer. No `Math.random`, no clock read inside the helper.
- Idempotence at the tool level: a second `settle_machine_auction` on the same listing returns `AUCTION_CLOSED` (`sold`) or `NEEDS_RELIST` (`not_sold`), so the same hammer cannot settle twice (`src/farmbench/tools/registry/machinery-auction.ts:145-158`).
- Relisting keeps the same listing id; settlement on a later day draws a different noise by design (day is part of the coordinate), so a relist is a new market day rather than a replay.

## What is broken or missing

- The **observation estimate** uses a different seed (`energyWeatherSeedForState(state)` instead of the run `context.seed`), so it is deterministic but not reproducible at settlement. This is the same defect as FB-49-01 seen from the determinism angle.
- No other determinism defect: the settlement path is seed-stable.

## Fix

See FB-49-01: pass the run seed into the observation estimate (or a documented shared seed resolver) so the two draws match.
