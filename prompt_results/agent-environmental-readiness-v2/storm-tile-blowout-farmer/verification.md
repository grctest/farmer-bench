# Verification ledger

Method: read the non-test `lat.md` documents, `README.md`, the prompt, and the cited source
files/symbols. Every claim in this folder is source-derived. No app, dispatcher probe, season, or
model provider was run, so runtime behavior is **not re-probed**.

## Claims checked against source

| Claim | Evidence |
|---|---|
| Storm risk is real and rain/wind scaled | `tile-drainage.ts#stormTileBlowoutProbability` |
| Blowout throttles capacity to 15% | `effectiveDrainageCoefficientMmPerDay` (`blowout = 0.15`) |
| Blowout queues a priced repair order | `agronomy-field-weather.ts#settleFieldWeatherAndSoil` -> `planOperation` + `createWorkOrder` |
| Repair tool restores capacity and posts cash | `infrastructure.ts#infrastructureToolEntries` (`repair_tile`) |
| Scheduler repair also posts cash | `crop-interventions.ts#applyTileRepairCompletion` |
| Repair floors condition at 0.9 | `tile-drainage.ts#repairTileBlowout` |
| Repair does not touch the waterway | `repairTileBlowout` return object |
| Waterway fraction always 0 in production | `field-work.ts` (`install_tile`, ignored args), `coop-system.ts` |
| Age term never supplied | `blowoutProbabilityForField` call sites |
| Roll is per tick, day-keyed, unphased | `settleFieldWeatherAndSoil`; `AGRONOMY_TICKS_PER_DAY = 4` |
| Sediment debits soil | `agronomy.ts` -> `applyErosionSoilDebit` |
| Sediment gated on tile | `agronomy.ts` (`tileInstalled === true`) |
| Night ponding infiltration differs | `automation.ts#advanceDrainageNight` vs `agronomy-field-weather.ts` |
| Profit lens is soil N/P/K | `lifecycle-drivers-environmental.ts` (`soilLens('storm-tile-blowout-farmer', ...)`) |

## Not performed (per batch rules)

- `bun test`, `bun run check`, `lat check`, or any full gate chain.
- `farmbench run`/`season`, dispatcher probes, or any live provider call.
- Any edit to source, tests, catalogs, configuration, or `lat.md/`.

## Open questions for a runtime pass

1. With seed 1, how many blowouts occur in 365 days, and what cash does repair consume?
2. Can the double-post in STB-01 be reproduced by activating an order and then calling
   `repair_tile`?
3. What is the actual daily hazard versus the published 0.01-0.9 curve?
4. Does a tileless drainage record throw in `advanceDrainageNight` (STB-08)?
