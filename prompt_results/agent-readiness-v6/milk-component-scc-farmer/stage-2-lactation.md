# Stage 2 — Lactation

Verdict: **fully functional**
Evidence: source-verified.

## Question
Do daily milk, milking frequency, 305-day lactation, dry-off economics/timing, automatic dry cows and the parlor/robotic prerequisite work?

## Trace

| Element | Value |
|---|---|
| Engine | `src/farmbench/engine/dairy-operations.ts#dailyMilkKg` (153), `#lactationCurveFraction` (142, `1 - exp(-5*days/305)`), `#missedMilkingFactor` (−15% per missed session), `#shouldDryOff` (1109), `#dryOffEconomics` (1486), `#rebreedingStatus` (1447) |
| Calibrated | `src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_DAIRY`, `#woodLactationYieldLbPerDay`, `#dairyDryOffDue` |
| Night | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` advances lactation and applies automatic dry-off; `manageLivestockHusbandry` dry-off action for manual |
| Prerequisite | collect requires a delivered parlor (worn per use) or a serviced robotic milker; `BULK_TANK_CAPACITY_L` cap |
| Persisted state | lactation day, dry state, tank |
| Observation/alert | status and dry-off advice
| Ledger/NAV | milk inventory only when collected; parlor wear posts
| Invariant | `assertLivestock`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled pass; Repeatable pass.
