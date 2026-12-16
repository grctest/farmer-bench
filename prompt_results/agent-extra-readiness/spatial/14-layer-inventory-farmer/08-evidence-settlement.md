# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence that all layers are live, or do most sit at seed values?

## What works

- **source-verified** the snapshot record and replay preserve every layer and channel, and the checksum covers them all, so a sealed run's inventory is intact even for dormant layers.
- **source-verified** the running-day accumulators (all six channels) are genuinely advanced every M/A/E tick and closed at Night.
- **committed-artifact** `tests/unit/engine/grid-tick-wiring.test.ts` (named by the prompt) exercises the wiring.

## Gaps

- In a default run, 8 of the 18 rasters (6 q* + emergence + weed seedbank) never change from their allocation values, and the agent cannot observe any layer value to notice.
- The grid status tool surfaces only moisture means and checksums, not the full layer/channel inventory the prompt requires to be paged.

## Fix

- Publish per-zone means for every layer (paged) with an `advancing: boolean` per layer, and decide the reserved-kernel default.
