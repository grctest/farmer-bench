# Stage 2 — Descriptive vs real

Question: confirm `get_value_of_information` is descriptive only, and identify the real purchase tools in `infoEconomyToolEntries`.

## What works

- `src/farmbench/tools/registry/info-value.ts#infoValueToolEntries` is a read-only entry (no state change; it returns sensors, subscriptions, scouting, trial estimates, forecast calibration and pricing views). Its handler spreads `...ADVISORY_PROJECTION_BASIS`-style labels and never calls a purchase helper (source-verified).
- The real purchasers are `buy_sensor`, `subscribe`, `scout_field_visit` and `run_strip_trial` in `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` (orders 275–865 region), plus `get_advice` in `info-advice.ts`.

## What is broken or missing

- The distinction is honest but easy to miss: `get_value_of_information` prices nothing itself, so an agent could mistake its `pricing` block for a quote. The response has no `mutation: false` field; the description says read-only.

## Evidence

- Source-verified: `info-value.ts` lines 1–210.
