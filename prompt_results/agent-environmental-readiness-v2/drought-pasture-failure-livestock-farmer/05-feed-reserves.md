# Stage 5 — Feed reserves

Cover days and drought-driven mortality settlement.

## What works

- `reserveCoverageDays` and `reserveQualityReport` ([[src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays]]) project feed cover and alert under one day.
- Drought reduces pasture intake, so the herd draws the feed reserve down; `feedSufficiency` then feeds condition drift and `dailyMortality` ([[src/farmbench/engine/livestock-reserves.ts#dailyMortality]]) settles head loss through `settleMortality` in the live tick.
- `conditionDrift` penalizes feed shortfall, so drought mortality is causal rather than a flat fee.

## What is broken or missing

- Drought does not raise feed *need* per head, only lowers supply; that is arguably correct, but the reserve report's cover days are computed from the unmultiplied water daily need (stage 3), so a drought's combined feed/water squeeze is split across inconsistent readouts.
- There is no aid-linked reserve readout: an agent cannot see, in the herd status, that a forage disaster filing would cover the projected deficit.

## How to fix

Publish projected feed cover alongside aid eligibility for the same event, and use the drought-aware water need. See F-M2.
