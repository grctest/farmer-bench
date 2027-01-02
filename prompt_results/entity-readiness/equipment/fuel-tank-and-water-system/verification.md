# Verification

Static and in-process re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. No dispatcher probe, `bun test` or live model provider was run.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` | Live caller |
|---|---|---|---|---|---|
| `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL` | yes | yes | yes | 9 | `refuel`, `inputs`, `observe`, `scheduler/index`, `machinery-system` |
| `src/farmbench/engine/machinery.ts#machineFuelBurnL` | yes | yes | yes | 6 | `machinery-system` fuel draw |
| `src/farmbench/engine/water-operations.ts#waterSystemStatus` | yes | yes | yes | 9 | `livestock-tick`, `registry-livestock`, `animal-care`, `foundation` |
| `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage` | yes | yes | yes | 4 | `events.ts` |
| `src/farmbench/engine/infrastructure-assets.ts#protectAssetsFromFlood` | yes | yes | yes | 3 | `protect_flood_assets` |
| `src/farmbench/tools/registry/machinery-repair.ts#repairStructureToolEntries` | yes | yes | yes | 1 | declaration-only slice; the live entry comes from `repairToolEntries` |
| `src/farmbench/engine/machinery.ts#resaleValueAtCondition` | yes | yes | yes | 9 | `sell_structure` via `structureResaleValueAtCondition` |
| `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` | yes | yes | yes | 4 | machine auction path; structures use `auctionSettlement` |
| `src/farmbench/engine/scenario.ts#STRUCTURES` | yes | yes | no (module const) | 3 | `buildStartingState` |
| `src/farmbench/engine/state/storage-state.ts#StructureState` | yes | yes | yes | 45 | state model |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 17 | dispatcher/runner observation |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 9 | runner/dispatcher |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 517 | all money paths |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 27 | scoring/snapshots |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 29 | `runTick` and dispatcher post-invoke |
| `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT` | yes | yes | yes | 3 | cold-start risk |
| `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` | yes | yes | yes | 7 | cold wear |
| `src/farmbench/tools/registry/machinery-logistics.ts#scheduleFuelDelivery` | yes | yes | no (module fn) | 3 | `orderYardFuel` and `refuel` |
| `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` | yes | yes (tool name string; entry is `layUpToolEntry`) | n/a | 9 | `machineryToolEntries` |
| `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` | yes | yes | no (module fn) | 2 | `createMachinerySystem` |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | yes | 7 | generated schema builder |

## Tool/schema registration

| Tool | Entry | Domain | Phase | Availability | Handler action / schema |
|---|---|---|---|---|---|
| `refuel` | `refuelToolEntry` (`machinery-logistics.ts:771`, order 73) | machinery | M/A/E | always (no state predicate) | `refuel`, no hand-written schema; fallback keys include `machineId`, `litres`, `source`, `grade` |
| `repair_structure` | `repairToolEntries` (`machinery-repair.ts:502`, order 46.5) | machinery | M/A/E | always; handler gates on `constructReady` + completed construct order | `repair_structure`, generated schema; handler reads `structureId`/`structure_id`, `conditionGain` |
| `sell_structure` | `structuresToolEntries` (`structures.ts:174`, order 46.6) | machinery | M/A/E | always | `sell_structure`, generated schema; refuses in-use/liened structures and ignores caller price args |
| `protect_flood_assets` | `infrastructureToolEntries` (`infrastructure.ts:920`, order 60) | operations | M/A/E | always; handler returns `NO_FLOOD` without an active flood or `payForSandbags` | closed hand-written schema `assetId`, `payForSandbags` |
| `manage_water_ops` | `waterOpsToolEntries` (`water-operations.ts:85`, order 105.1) | water | M/A/E | always | `manage_water` switch over `frost/trough/heater/pivot/outlet/block/unblock/status/winterise`; schema extends fallback with `action`/`verb` |
| `manage_livestock` (`action=water`) | `livestockToolEntries` | livestock | M/A/E | livestock domain gate | `waterAction` (`fill/test/treat/thaw/repair`) handled in `waterLivestock`; `quantityL` is a caller input bounded to one day's need |

Notes:
- `repair_structure`, `sell_structure` and `refuel` rely on the generated schema path (`toolArgSchema` + `fallbackArgKeysFor`). The handler-read keys (`structureId`, `structure_id`, `conditionGain`, `machineId`, `litres`, `source`, `grade`) are all present in `TOOL_ARG_KEYS_BY_NAME`/`ALL_TOOL_ARG_KEYS`.
- `repairStructureToolEntries` is exported but referenced nowhere else; the live registry uses `repairToolEntries`. This is documentation/export drift (FTW-12/13 class), not a missing handler.

## Source files cited

- `src/farmbench/engine/infrastructure-assets.ts` — present
- `src/farmbench/engine/infrastructure-service.ts` — present (`STRUCTURE_FAILED_CONDITION_PCT = 20`)
- `src/farmbench/engine/fuel-pricing.ts` — present (`FUEL_BULK_DISCOUNT_TIERS`, `FUEL_DELIVERY_FEE_CENTS_PER_L`, `fuelDeliveryCostCents`)
- `src/farmbench/engine/ledger.ts` — present
- `src/farmbench/engine/machinery-system.ts` — present (`deliverDueFuel`, `applyYardTankLeak`)
- `src/farmbench/engine/machinery.ts` — present
- `src/farmbench/engine/observe.ts`, `observe-alerts.ts`, `observe-views.ts` — present
- `src/farmbench/engine/scenario.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/state/storage-state.ts` — present
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/engine/water-operations.ts` — present
- `src/farmbench/engine/livestock-tick.ts`, `livestock-tick-helpers.ts`, `livestock-husbandry.ts`, `livestock-reserves.ts` — present
- `src/farmbench/runner/dispatcher.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts` — present
- `src/farmbench/tools/registry/machinery-logistics.ts` — present
- `src/farmbench/tools/registry/machinery-repair.ts` — present
- `src/farmbench/tools/registry/structures.ts` — present
- `src/farmbench/tools/registry/infrastructure.ts` — present
- `src/farmbench/tools/registry/water-operations.ts` — present
- `src/farmbench/tools/livestock/registry-livestock.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/finance.md` | yes |
| `lat.md/events-markets.md` | yes |
| `lat.md/machinery-labor.md` | yes |
| `lat.md/land-water.md` (+ `#Farm utilities`) | yes |
| `lat.md/livestock.md` | yes |
| `lat.md/weather.md` | yes |
| `lat.md/scheduler.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/marketing-channels.md` | yes |
| root `README.md`, `CHANGELOG.md` | yes |

## In-process source evaluation (not a dispatcher probe)

Executed `bun` against `/tmp` (no repo files touched) importing the current engine:

| Evaluation | Result |
|---|---|
| Opening `fuel_tank` | `{capacity:2000, capacityUnit:'L', condition:80, resaleValueCents:300000, fullResaleValueCents:375000}` |
| Opening `water_system` | `{capacity:1, capacityUnit:'farmstead', condition:70, resaleValueCents:500000, fullResaleValueCents:714286}` |
| `dieselQuoteCentsPerL` at day 1 | `120` |
| `structureResaleValueAtCondition(fuel_tank)` / `structureSaleBasisCents` | `300000` / `375000` |
| `structureResaleValueAtCondition(water_system)` / `structureSaleBasisCents` | `500000` / `714286` |
| `waterSystemStatus(state, H-001, seed, day 1)` | `supplyL: 0, condition: 70, freezeFraction: 0.28, failed: false` |

## Summary

- Anchors checked: 22; missing: 0.
- Module-private anchors: `scheduleFuelDelivery`, `STRUCTURES`, `applyMachineOdometer`.
- Declaration-only slice: `repairStructureToolEntries` (1 occurrence).
- `lat.md` references unresolved: 0.
- Runtime probe: not performed.

## Implementation verification (2027-01-02)

Commands run against the fixed tree:

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/equipment-fuel-tank-and-water-system.test.ts` | 25 pass, 0 fail (117 expect calls) |
| `bun test tests/unit/engine/fuel-tank-leak.test.ts` | 1 pass, 0 fail |
| `bunx biome check` on touched source/test files | targeted diagnostics fixed; remaining warnings/errors are pre-existing in shared files |
| scoped `tsc --noEmit` over the entity test file | killed after 90s — pulls the whole dependency graph; environment-limited, no runtime type failure observed |

New regression cases added in `tests/unit/entity-readiness/equipment-fuel-tank-and-water-system.test.ts` cover: yard refuel refusal after selling `fuel_tank` (`FUEL_TANK_MISSING`); water-system failure at condition 19 vs alive at 21; opening-utility `repair_structure` and water prerequisite `repair_structure`; `get_structure_status` net sale quote (300000 / 9000 / 15000 / 276000); stock-water fill pumping fee and one-per-day heater energy; observation fuel-tank and per-herd water-system blocks; and `fuelTankLeakLitres === tankLeakLossLitres`.
