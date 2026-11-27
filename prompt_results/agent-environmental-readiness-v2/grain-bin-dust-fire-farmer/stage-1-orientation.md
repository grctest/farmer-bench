# Stage 1 — Orientation

**Question:** does the agent see bin moisture, temperature, dust-fire score and spoilage state?

## What works

- `buildObservation` publishes a `binDustRisk` view computed from `binDustFireRisk(lot, weatherView.tMaxC, weatherView.relativeHumidityPct)` for every lot with moisture data, with `{ lotId, riskIndex, advisory: riskIndex > 40 }` (`src/farmbench/engine/observe-views.ts:1103-1118`). This closes the prior audit's "no pre-entry risk observation" finding at the observation level.
- A registered read-only `get_bin_safety_status` tool (`src/farmbench/tools/registry/infrastructure.ts`, `binSafetyStatus` usage) returns per-lot `binDustFireRisk`, `advisory`, `lossRisk`, `moisturePct`, `grainTemperatureC`, `relativeHumidityPct`, `wetHoldingHours`, `wetHoldingLimitHours`, `grade` and `enablingTool: 'bin_entry'` (`src/farmbench/engine/bin-entry.ts:124-170`).
- Sale-side lot observations include `mycotoxinRiskIndex`, `sampleGradeSuspected`, `wetHoldingHours` and `wetHoldingLimitHours` (`observe-views.ts:336-374`; `observe.ts:586`).
- Fallback schemas expose `bin_entry`, `get_bin_safety_status`, `lotId`, `moisturePct`, etc.

## What is broken / missing for an agent

- The dust score uses **ambient forecast max temperature/humidity**, not each lot's stored `grainTemperatureC`/`grainHumidityPct` (the entry path does use lot values when present, `bin-entry.ts:91-92`). A bin that has heat-rotted internally can look safe in the daily observation.
- `advisory` uses a hardcoded 40 while the loss threshold is `BIN_DUST_FIRE_LOSS_THRESHOLD = 60` (`bin-entry.ts:30,1116`); the observation does not say how close a lot is to actual loss.
- No proactive grain-safety alert source: `BIN_DUST_FIRE_LOSS` is absent from `NOTICE_TOOL_BY_CODE` (`observe-alerts.ts:1408-1435`), so the notice has no enabling tool, and there is no `grainSafetyAlerts()` in the alert assembly.

## How to fix

Use `lot.grainTemperatureC ?? weather.tMaxC` and `lot.grainHumidityPct ?? weather.RH` in the `binDustRisk` view; add `lossRisk: riskIndex > BIN_DUST_FIRE_LOSS_THRESHOLD`; map `BIN_DUST_FIRE_LOSS: 'get_bin_safety_status'` in `NOTICE_TOOL_BY_CODE` and add a `grainSafetyAlerts()` source.

**Docs:** `lat.md/environmental-systems.md#Worker safety`, `lat.md/tools#Observations`.
