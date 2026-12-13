# Verification

## Run identity

Seed 1 (repeats 2, 3); ruleset `standard`; standard diversified farm;
observability `full`; livestock detail `herd`; perturbation `baseline`;
difficulty `standard`; stance `pragmatist`; 365 days (730 for carryover).
**Runtime not re-probed.**

## Source-derived checks

| Check | Result | Evidence |
|---|---|---|
| Three catalog ids exist and are absent from opening fleet | pass | `equipment.json` tmr/milking/bulk rows; `starting_fleet:1001+` |
| TMR calibration debit consumed at feed | pass | `inputs.ts:969`; `registry-livestock.ts:976-977` |
| Parlor calibration overdue reaches SCC/components | pass | `registry-livestock.ts:1468-1477,1673,1756-1762` |
| Parlor capacity enforced | pass | `registry-livestock.ts:1314-1345` |
| Tank cooling/dump reaches milk loss | pass | `livestock-tick.ts:1528-662` |
| Milk outlet gate shared across outlets | pass | `dairy-operations.ts:911-991` |
| Milk spoilage priced at sale | pass | `registry-livestock-sales.ts:1296-1300` |
| Caller tank temperature ignored | pass | `registry-livestock.ts:1676-1682` |
| Tank capacity single authority | **fail** | F1 |
| Mixer requires tractor/operator | **fail** | F2 |
| Liner hours consequence | **fail** | F3 |
| Collect uses herd-bound parlor | **fail** | F4 |
| Fire/spill seams exist for fleet | pass | `machinery-system.ts`; `machinery.ts` |

## Authorized probes

None.

## Replay and year-boundary assertions

Source once-key/idempotency design asserted. Not executed: replay of
mix -> feed -> collect -> dump, a 730-day carryover, or a second lactation.
Recommended before ranking.

## Non-re-probed statements

All runtime behavior is **not re-probed**. No tests, lint, typecheck,
`lat check`, full checks or providers were run.

## Queries used

`tmr_mixer|milking_parlor|bulk_tank`, `calibrationDays?.[`,
`tmrCalibrationDebitPct|calibrationDebitPct`, `linerHours`,
`parlorCalibrationOverdue`, `milkCapacityL|TANK_FULL`,
`dairyTankTick|tankDumpNotice|tankDumpShare|dumpedMilkLossCents`,
`milkSpoilageShare`, `milkOutletBlock`, `assessFeedHazard|rationSwitchPenalty|sortingWastePct|assessBunkSpace`,
`attach_tank|bind_tank`, `milkingParlorMachineId`.
