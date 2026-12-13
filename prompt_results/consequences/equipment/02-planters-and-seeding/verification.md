# Verification

## Method

Source-only audit of `src/farmbench/**`, `src/farmbench/catalog/data/equipment.json`
and `lat.md/`. No app, dispatcher probe, test, lint, typecheck, `lat check`,
full check chain or live provider was run (batch RULES). Runtime behavior is
**not re-probed**.

## Source-derived checks

| # | Check | Result | Evidence |
|---|---|---|---|
| V1 | Three planter ids exist in the catalog | Pass | `equipment.json` machine rows |
| V2 | Only `planter_8row` is in the opening fleet | Pass | `equipment.json#starting_fleet` |
| V3 | Tractor-mounted power requirement is enforced at bind | Pass | [[src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict]] |
| V4 | Planter crop scope enforced when a scoped planter is bound | Pass | same |
| V5 | Specialist potato planter is required for potato | **Fail** | empty-scope 8-row passes; no source reference to `potato_planter_4row` |
| V6 | Plant completion writes stand, seed quality, population, compaction | Pass | [[src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion]] |
| V7 | Planter calibration error reaches the stand | Pass | same (`planterSeedErrorPct`, `unevenEmergencePenaltyPct`) |
| V8 | Queued order does not consume seed; dispatch does, once | Pass | [[src/farmbench/engine/scheduler/index.ts#createSchedulerSystem]], [[src/farmbench/engine/input-market.ts#consumeSeedInventoryForPlantOrder]] |
| V9 | Cancelling an active plant reverses seed | **Fail** | `cancel_work_order` in [[src/farmbench/tools/registry/scheduler.ts]] |
| V10 | Seed contamination has a producer | **Fail** | no writer of `SeedLotState.contamination` |
| V11 | Seed exit gate is consumed by any outlet | **Fail** | [[src/farmbench/engine/crop-completion.ts#seedLotExitGate]] has no caller |
| V12 | `clean_implement` is registered | **Fail** | [[src/farmbench/tools/registry/machinery.ts#machineryToolEntries]] |
| V13 | Fouling affects fuel/wear or refuses | **Fail** | `implementFoulingPct`/`implementCleaningGate` uncalled |
| V14 | Replant path is priced and consumes real seed | Pass | [[src/farmbench/engine/timing-curves.ts#replantEconomics]], planting path |
| V15 | Repair once-key prevents double post | Pass | [[src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries]] |
| V16 | Sale/auction ignore caller price labels | Pass | `sell_machine` `ignoredArgs`; [[src/farmbench/engine/machinery.ts#auctionRealisedGrossCents]] |
| V17 | Service full-heals and bypasses downtime | **Fail** | `runScheduledMaintenance` |

## Replay / year-boundary assertions (source-derived, not executed)

- `inputMarketSeedConsumption.workOrderIds` and `effectData.seedSettled` prevent
  double seed consumption across retries.
- `cropStand` is annual; no year-rollover reset of `compaction` or machine
  condition was found.
- Calibration ordinals are absolute day ordinals and survive the year wrap.
- Repair/fire once-keys persist in the journal.

## Authorized probe evidence

None.

## Explicit non-re-probed statements

- Seeds 1/2/3 and 365/730-day outcomes.
- Seeded frost, crusting, replant and breakdown draws.
- Buyer refusal for thin/failed/contaminated stands.
- Human/agent observability of the notices.
