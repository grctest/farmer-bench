# Stage 2 — Light programme

Question: does the agent set light hours through a real tool with bounded cost and a persisted value?

## What works

- **source-verified** `manage_poultry action=light` validates 8-18 hours (`LAY_LIGHT_HOURS_MIN` floor), stamps `batch.photoperiodHours` on the eligible batch (or every batch when `batchId` is omitted), and refuses an ambiguous multi-batch herd for molt with `BATCH_REQUIRED`.
- **source-verified** the value persists on the batch and is read by `layerLayMultiplier` and the nightly programme, so the tool is the single writer.
- **source-verified** lighting and molt target the optional `batchId`, and a forced molt is a priced 2,500-cent persistency reset.

## Gaps

- **source-verified** the light action charges nothing: no electricity cost per hour or per lumen, so raising light from 12 to 14 h is free output. The prompt notes "lighting is still free".
- Daylight is not a state input: an indoor layer house light setting is fully controllable, ignoring the season, which may be intended but is not documented.
- There is no upper penalty for 18 h (no stress/welfare cost).

## Fix

- Charge a per-hour electricity cost on the light action and add a welfare penalty above e.g. 16 h; document that house lighting overrides daylight.
