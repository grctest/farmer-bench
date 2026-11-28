# Stage 2 — Cold-wet assessment: are wet-cold conditions actually detected?

Purpose: verify `assessColdWetNewborn` detects risk and reaches the tick. **Verdict: detection and wiring are real, but the read surface hides the detail.**

## Design intent

`lat.md/nutrient-herd-detail.md#Body condition and hazards`:47; `lat.md/weather.md#Daily weather`:7.

## Source verification

- `livestock-ration.ts:1063+` `assessColdWetNewborn` takes tMin/precip/newborn and returns `code`, `exposure`, `newbornLossShare`, `healthPenalty`, `outputMultiplier` `[source-verified]`.
- `livestock-husbandry.ts:535-548` applies the assessment to health, gain/yield and `headLost`; tick wiring at `livestock-tick.ts:722-747` `[source-verified]`.
- Reads publish only `coldWetRisk` boolean (`foundation.ts:485`, `observe-views.ts:2225`) (M6) `[source-verified]`.

## What works

A cold, wet day with stale bedding genuinely reduces condition and kills newborns in the nightly pass.

## What is broken or missing for an AI agent

- **M6:** the agent cannot see `exposure` or `newbornLossShare` to rank interventions `[source-verified]`.

## How to fix

Publish the full assessment in both read surfaces. See `findings-and-fixes.md` M6.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence.
