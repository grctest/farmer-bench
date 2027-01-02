# Verification

Static verification on 2026-12-29 against the current `src/` and `lat.md/`
tree. Seed `1`, standard ruleset, `standard` opening, 365-day horizon.
No runtime probe or `bun test` was run.

## Prompt-named source anchors

| Anchor | File | Symbol | Exported | Live callers | Evidence |
|---|---|---|---|---|---|
| `catalog/equipment.ts#parseEquipmentCatalog` | yes | yes | yes | loader, tests | source-verified |
| `catalog/equipment.ts#EQUIPMENT_OPERATIONS` | yes | yes | yes | schema, work orders | source-verified |
| `catalog/equipment.ts#validateMachine` | yes | yes | yes | parser | source-verified |
| `catalog/grain-handling.ts#loadGrainHandlingCatalog` | yes | yes | yes | loader, drying | source-verified |
| `engine/machinery.ts#checkMachineConfigure` | yes | yes | yes | configure, tests | source-verified |
| `engine/machinery.ts#headerCoversCrop` | yes | yes | yes | capability, configure, tests | source-verified |
| `engine/machinery.ts#COMBINE_SETTING_WINDOWS` | yes | yes | yes | planner speed, loss helper | source-verified |
| `engine/machinery.ts#combineRotorLossPct` | yes | yes | yes | `applyCombineLoss` (short-circuited), tests | source-verified |
| `engine/machinery.ts#crackedGrainDockPct` | yes | yes | yes | `applyCombineLoss` (short-circuited), tests | source-verified |
| `engine/machinery-system.ts#applyCombineLoss` | yes | yes | no | `createMachinerySystem` tick | source-verified |
| `engine/machinery.ts#applyMachineWear` | yes | yes | yes | Night wear pass, tests | source-verified |
| `engine/machinery.ts#weatherWearMultiplier` | yes | yes | yes | wear, observe, scheduler | source-verified |
| `engine/machinery.ts#breakdownHazard` | yes | yes | yes | Night hazard, tests | source-verified |
| `engine/machinery.ts#machineGrounded` | yes | yes | yes | capability, scheduler, status | source-verified |
| `engine/machinery.ts#GROUNDED_CONDITION` | yes | yes | yes | grounded checks | source-verified |
| `engine/machinery.ts#machineFuelBurnL` | yes | yes | yes | tank draw, fuel helper | source-verified |
| `engine/machinery.ts#machineHoursUntilService` | yes | yes | yes | status, service gate | source-verified |
| `engine/machinery.ts#machineMaintenanceCostCents` | yes | yes | yes | maintenance tool, Night service | source-verified |
| `engine/calibration.ts#CALIBRATION_KINDS` | yes | yes | yes | calibrate, status, specs | source-verified |
| `engine/calibration.ts#CALIBRATION_INTERVAL_DAYS` | yes | yes | yes | calibrate, status | source-verified |
| `engine/machinery-system.ts#applyCalibrationConsequences` | yes | yes | no | `createMachinerySystem` tick | source-verified |
| `engine/equipment-acquisition.ts#buyMachine` | yes | yes | yes | `buy_machine` | source-verified |
| `engine/equipment-acquisition.ts#leaseMachineCostCents` | yes | yes | yes | `lease_machine` | source-verified |
| `engine/equipment-acquisition.ts#sellMachine` | yes | yes | yes | `sell_machine` | source-verified |
| `engine/machinery.ts#repairDowntimeDays` | yes | yes | yes | `machineRepairQuote` | source-verified |
| `engine/machinery.ts#repairQuoteCents` | yes | yes | yes | dealer quote | source-verified |
| `engine/machinery.ts#repairNetNavCents` | yes | yes | yes | repair tool, quote | source-verified |
| `engine/machinery.ts#resaleValueAtCondition` | yes | yes | yes | valuation, status | source-verified |
| `engine/machinery.ts#realisticResaleValueCents` | yes | yes | yes | valuation, quote, NAV | source-verified |
| `engine/machinery.ts#auctionRealisedGrossCents` | yes | yes | yes | auction quote | source-verified |
| `engine/machinery.ts#auctionSettlement` | yes | yes | yes | sell/auction/settle | source-verified |
| `engine/drying.ts#safeStorageMoisture` | yes | yes | yes | drying/storage paths | source-verified |
| `engine/storage-logistics.ts#storageCapacityAvailable` | yes | yes | yes | `unload_grain`, storage | source-verified |
| `engine/machinery.ts#dieselQuoteCentsPerL` | yes | yes | yes | refuel, inputs | source-verified |
| `tools/registry/machinery-logistics.ts#refuelToolEntry` | yes | yes | yes | registry | source-verified |
| `tools/registry/machinery.ts#machineryToolEntries` | yes | yes | yes | registry | source-verified |
| `engine/observe.ts#buildObservation` | yes | yes | yes | observation | source-verified |
| `engine/tick.ts#runTick` | yes | yes | yes | facade / runner | source-verified |
| `engine/ledger.ts#postLedgerEntry` | yes | yes | yes | every posting | source-verified |
| `engine/scoring.ts#scoreFarmRun` | yes | yes | yes | runner/results | source-verified |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | dispatcher, facade, tick | source-verified |

Additional symbols cited by the prompt's implementation notes:

| Anchor | Exported | Note |
|---|---|---|
| `engine/machinery.ts#COLD_START_UPSET_PCT` | yes | `0.25` |
| `engine/machinery.ts#COLD_WEAR_MULTIPLIER` | yes | `4` |
| `tools/registry/machinery-logistics.ts#lay_up_machine` | no (tool name) | registered by `layUpToolEntry`, `name: 'lay_up_machine'` |
| `engine/crop-quality.ts#harvestGradeForCrop` | yes | harvest grade authority |
| `tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | schema derivation |
| `engine/machinery-system.ts#applyMachineOdometer` | no | called every tick |
| `engine/machinery.ts#MACHINE_LAY_UP_COST_CENTS` | re-exported | defined in `machinery-system.ts` |
| `engine/machinery.ts#COMBINE_ROTOR_LOSS_BASE_PCT` | yes | `2` |

## Key live symbols verified

- `catalog/data/equipment.json` row: `id combine_class9`, `name "Combine (class 9)"`,
  `kind combine`, `tier T2`, `acres_per_hour 7`, `fuel_l_per_hour 45`,
  `grain_tank_bu 420`, `purchase_price_cents 24000000`,
  `used_price_cents 12600000`, `lease_cents_per_month 540000`,
  `lead_time_days 35`, `fuel_capacity_l 700`,
  `capabilities ["harvest","unload_grain","transport_machine"]`,
  `crop_scope []`. Absent from `starting_fleet`.
- `startFleet` has `combine_class7`, `grain_header_20ft`, `corn_header_8row`,
  `grain_truck_25t`; no class-9 row.
- `machineCapabilityVerdict`, `machineServiceOverdue`, `machineBreakdownProbability`,
  `applyHarvestDowntime`, `combineLossFromSettings`, `headerCompatibilityForCrop`,
  `harvestToInventory`, `withWetHoldingClockAtHarvest`,
  `machineryAuctionQuoteFor`, `completeReadyRepairs`, `runScheduledMaintenance`,
  `applyMachineColdExposure`, `applyMachineLayUp`, `repossessExpiredLeases`.
- `scoreFarmRun` → `collectRawSums` sums `machine.resaleValueCents` into the
  `machinery` NAV bucket; forced liquidation hairut is `0.75`.
- `assertStateInvariants` calls machine seam checks (conditions, tanks, fuel,
  availability dates, combine settings, auctions).

## Unresolved prior claims re-checked

| Prior claim | Current result |
|---|---|
| COMMON-06 recommendationId absent from buy schema | Resolved: `fallbackArgKeysFor` admits and normalizes it. |
| COMMON-08 lay-up silent Night no-op | Resolved: `lay_up_machine` posts 8,500¢ and returns `NO_COVERED_STORAGE`/`SHED_FAILED`. |
| Invariants only at effect/tick boundaries | Resolved: dispatcher runs `assertStateInvariants` post-invoke (`runner/dispatcher.ts:1660`). |
| F-EQ-02 odometer only in realism | Resolved: `applyMachineOdometer` runs unconditionally each tick. |
| Acquisition tank / rotor-loss notice-only | Resolved: `catalogFuelStamp` fills 700 L; harvest completion writes graded lot value. |
| C9-03 no annual cold-exposure cap | **Not reproduced**: `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` is enforced. |
| C9-01 used NAV basis far below price | **Still open** (C9-01). |

## Notes on export status

`applyCombineLoss`, `applyCalibrationConsequences`, `applyMachineOdometer`,
`applyMachineLayUp`, `applyMachineColdExposure` and their `MachineState`
helpers are module-private engine internals, not public API. Their
non-export is not treated as a defect (prior report F-01..F-04); the only
consequence is that they cannot be unit-tested directly from outside the
module, which is why the committed regressions exercise the public completion
and system paths instead.

## Test artifacts read (not executed)

- `tests/unit/entity-readiness/equipment-combine-class9.test.ts`
  (CC9-001..007).
- `tests/unit/engine/machinery-09-gaps.test.ts` (lead time 35, combine helpers).
- `tests/unit/entity-readiness/contractors-equipment-dealer.test.ts`,
  `tests/unit/runner/tool-dispatcher-continued.test.ts` (references).

## Post-implementation verification (2027-01-02)

All commands were run against the working tree after the fixes below.

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/equipment-combine-class9.test.ts` | **28 pass, 0 fail** (CC9-001..CC9-013) |
| `bun test tests/unit/engine/enh-combine-unload.test.ts tests/unit/entity-readiness/equipment-combine-class7-impl.test.ts tests/unit/entity-readiness/equipment-combine-class9.test.ts` | **43 pass, 0 fail** |
| `bun test tests/unit/engine/machinery-09-gaps.test.ts tests/unit/entity-readiness/equipment-combine-class7.test.ts` | **30 pass, 0 fail** |
| `bun test tests/unit/engine/stored-quality-aging-readiness.test.ts tests/unit/tools/registry-inventory.test.ts` | **19 pass, 0 fail** |
| `bunx biome check <touched files>` | Only pre-existing warnings; all errors introduced by this work fixed |
| `lat check md` | No new errors from `lat.md/crop-operations.md`; 3 pre-existing broken links on other lines remain |
| `tsc --noEmit` (targeted file list) | Environment-limited: timed out after 150 s without reporting any diagnostics |

### Neighbouring suites with pre-existing failures (not caused by this work)

| Command | Result |
|---|---|
| `bun test tests/unit/agent-readiness-v6-combine-settings.test.ts` | 2 pre-existing failures: C32-F4 (`OUTSIDE_HARVEST_WINDOW`) and C32-R2 (`ZONE_NOT_MATURE`); C32-F2 now passes |
| `bun test tests/unit/entity-readiness/equipment-corn-header-8row.test.ts` | Pre-existing failures: F-01 opening-resale anchor, F-05 `ZONE_NOT_MATURE`, F-08 cold exposure, F-13 `sell_grain` message |
| `bun test tests/unit/entity-readiness/equipment-grain-header-20ft.test.ts tests/unit/entity-readiness/equipment-grain-truck-25t.test.ts` | Same pre-existing F-01/F-05/F-08 failures plus a haul-distance assertion |

### Regression coverage added

- `CC9-002` partial-unload loop drains grain above the 420 counter and does not
  strand remainders; an over-request above the tank is refused; a full bin is
  still non-destructive.
- `CC9-008` headerless combine grain harvest refused with
  `IMPLEMENT_INCOMPATIBLE` / `configure_machine`; matched header accepted.
- `CC9-009` `unload_grain` to `grain_truck_25t` succeeds within the 25 t payload
  and refuses an over-payload move.
- `CC9-010` `COMBINE_SETTINGS_LOSS` notice exposes `configure_machine` and the
  notice map agrees.
- `CC9-011` `repairDowntimeDays`/`machineRepairQuote` return 5 days for a
  condition <20 breakdown and 2 days for a healthy unit.
- `CC9-012` T2 `buy_machine` refusal names `manage_workforce` and the
  hire-then-certify steps.
- `CC9-013` new purchase NAV equals the 25% sale-basis haircut; used purchase
  NAV equals used price less the same haircut.
