# Stage 8 - Evidence and settlement

## Is one effect + one wear charge visible in settled state?

- Wear is a persisted `conditionPct` write in `extendedSystems.automationAssets.assets` (`useAutomationAsset`, `automation-assets.ts:249-272`), not a log-only event.
- Effects settle into real state sections (herd feed/milk/eggs, dryer, pivot tuning, etc.) through `applyAutomationEffect` (`automation-effects.ts:801-847`).
- The Night execution log is persisted as `extendedSystems.lastAutomationNight = { yearIndex, day, executions }` (`automation.ts:812-821`) and read by `get_power_status` (`operations.ts:930`).
- Condition/service state is projected to the observation and to `get_automation_status` (`automation-assets.ts:668-710`; `operations.ts:779-830`).
- Outage state advances after the effects (`advancePowerNight`, `automation.ts:803`; `power-system.ts:361-405`), so the night that is logged is the night that was powered.

## What is not proven here

- No fixed-seed 365-day run was executed in this batch, so "one effect and one wear charge per night over a season" is **not re-probed**. The once-per-night argument is structural (`wornAssets` + `didWork` guard) and source-verified.
- The execution log keeps only the latest night, so a wear discrepancy from an earlier night cannot be reconstructed from it (F4).

## Verdict

The automation slice is functional and observable, not cosmetic: unpowered/unserviced assets stop, and wear is single-charged per night. Remaining items are low-severity readout/economics details.
