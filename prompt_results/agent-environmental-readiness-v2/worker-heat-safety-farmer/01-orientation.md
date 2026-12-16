# Stage 1 — Orientation

Question: does `get_safety_status` expose certifications, coverage, incidents and the enabling tools?

## What works

- **source-verified** `get_safety_status` (`src/farmbench/tools/registry/observe.ts#observeToolEntries`, order 56) publishes required certifications, worker coverage, incident count and recent safety/regulatory notices; lat.md `environmental-systems#Worker safety` documents the same surface.
- **source-verified** `get_worker_exposure` (`src/farmbench/tools/registry/labor.ts:2085`) returns PPE allocation, heat factor, strain rate, incidents, reserve-adjusted crew capacity and conduct counters for a named worker.
- **source-verified** `schedule_safety_inspection` books a paid inspection and `buy_ppe` stocks equipment, so the readout has actions behind it.

## Gaps

- The status read does not publish the current heat factor or the day's tMax; the agent has to cross-read weather.
- Coverage is a percentage, not a per-worker list of missing certifications with the enabling training tool.
- The exposure tool's temperature source is raw `dailyWeather`, not the regime-aware read used at settlement (see [02](02-heat-response.md)).

## Fix

- `src/farmbench/tools/registry/observe.ts`: add `heatFactor`, `tMaxC` and per-worker `missingCertifications` with training enabling tools to `get_safety_status`.
