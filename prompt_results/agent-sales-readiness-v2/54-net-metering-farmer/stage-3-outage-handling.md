# Stage 3 - Outage handling

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/engine/power-system.ts#reportGridOutage` (246), `#advancePowerNight` (361), `#generatorNightFuelLitres` (347), `src/farmbench/tools/registry/operations.ts` outage tool (913-930), `src/farmbench/engine/automation.ts:850`.

## What works

- `reportGridOutage` persists `gridUp: false`, a bounded `outageDaysRemaining` (1..MAX_OUTAGE_DAYS), a normalized cause from a closed set, and refuses a duplicate (`ALREADY_OUT`) unless `extend`.
- `advancePowerNight` is called every Night from `runNightAutomations` (`automation.ts:850`): it decrements the outage, restores `gridUp` at zero, and while a generator carries load it burns litres and posts a real `utilities` debit / `cash` credit for delivered fuel cost (`power-system.ts:370-391`). A running outage therefore has an economic consequence.
- The outage command is exposed through the operations tool and also driven by events (`events.ts:1149`, `:1255`).

## What is broken

No defect: state mutation, fuel cost and automation pausing are all real.

## Fix

None.
