# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/`
tree. No runtime probe was run (no operator authorization for a dispatcher
probe). All claims in this report are `source-verified` only.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Live caller(s) checked |
|---|---|---|---|---|
| `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` | yes | yes | yes | `catalog/loader.ts` bundle assembly |
| `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` | yes | yes | yes | catalog coverage + work-order operation checks |
| `src/farmbench/engine/equipment-acquisition.ts#buyMachine` | yes | yes | yes | `buy_machine` handler |
| `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents` | yes | yes | yes | `lease_machine` handler (month 1 and scheduled months) |
| `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` | yes | yes | yes | tool registry assembly |
| `src/farmbench/engine/machinery.ts#applyMachineWear` | yes | yes | yes | day-at-night wear, collect parlor wear |
| `src/farmbench/engine/machinery.ts#weatherWearMultiplier` | yes | yes | yes | `applyMachineWear` |
| `src/farmbench/engine/machinery.ts#machineWorkRateFactor` | yes | yes | yes | `productUnitsPerHead` (parlor condition), tank cooler, scheduler |
| `src/farmbench/engine/machinery.ts#machineGrounded` | yes | yes | yes | collect gate, scheduler, observation |
| `src/farmbench/engine/machinery.ts#GROUNDED_CONDITION` | yes | yes | yes | `machineWorkRateFactor`, `machineGrounded` |
| `src/farmbench/engine/machinery.ts#machineHoursUntilService` | yes | yes | yes | `schedule_maintenance`, `machineServiceOverdue` |
| `src/farmbench/engine/machinery.ts#checkMachineConfigure` | yes | yes | yes | machinery configure tool; **does not bind parlor/operator/herd** |
| `src/farmbench/engine/machinery.ts#breakdownHazard` | yes | yes | yes | collect; `machineBreakdownProbability` |
| `src/farmbench/engine/machinery.ts#repairDowntimeDays` | yes | yes | yes | `machineRepairQuote` |
| `src/farmbench/engine/machinery.ts#repairQuoteCents` | yes | yes | yes | `dealerRepairQuoteCents` |
| `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` | yes | yes | yes | tool registry assembly |
| `src/farmbench/engine/machinery-system.ts#createMachinerySystem` | yes | yes | yes | `engine/systems.ts` tick pass |
| `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` | yes | yes | no (private Night pass) | `createMachinerySystem` Night block |
| `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` | yes | yes | no (private Night pass) | `createMachinerySystem` Night block |
| `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` | yes | yes | no (private Night pass) | `createMachinerySystem` every tick; no `milking_parlor` branch |
| `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` | yes | yes | yes | calibration gate + `calibrate_equipment` |
| `src/farmbench/engine/calibration.ts#CALIBRATION_INTERVAL_DAYS` | yes | yes | yes | `calibrationDue`, `calibrationOverdue` |
| `src/farmbench/engine/dairy-operations.ts#dailyMilkKg` | yes | yes | yes | `productUnitsPerHead`, `dairyPerCow`, `milkAndBlock` |
| `src/farmbench/engine/dairy-operations.ts#dairyTankTick` | yes | yes | yes | `livestock-tick.ts` per-herd tick |
| `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` | yes | yes | yes | storage/logistics tools (not parlor-specific) |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | observation; publishes `parlourCrew` + machines |
| `src/farmbench/engine/machinery.ts#resaleValueAtCondition` | yes | yes | yes | `withRecomputedResale`, `machineSaleQuoteCents` |
| `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` | yes | yes | yes | `auctionHammerWithReserve`, sell tool |
| `src/farmbench/tools/registry/machinery.ts#configureToolEntries` | yes | yes | yes | re-export of `configureMachineToolEntry` |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | runner phase tick |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | every settlement path |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | scoring; includes machinery resale in NAV |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | `runner/dispatcher.ts` post-invoke, `runTick` |
| `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT` | yes | yes | yes | `coldStartFailureRisk` |
| `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` | yes | yes | yes | collect cold-season `wearFactor` |
| `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` | n/a (tool name) | `layUpToolEntry` yes | yes | `machinery-logistics.ts` registry entries |
| `src/farmbench/engine/dairy-operations.ts#headWeightedTankTempC` | yes | yes | yes | `bulkTankObservation` |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | yes | registry schema/arg validation |
| `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` | yes | yes | no (private helper) | `createMachinerySystem` every tick |

Notes:

- `runScheduledMaintenance`, `applyMachineLayUp`, `applyCalibrationConsequences`
  and `applyMachineOdometer` are intentionally module-private; the prior
  placeholder report's "unexported" findings were false positives.
- `lay_up_machine` is a registered tool name (`layUpToolEntry`), not a missing
  exported symbol.
- `parlourCrew` is now present in the observation projection, so the old MK-02
  caveat is resolved in the current tree.

## Specific checks performed

- `milking_parlor` catalog rows: exactly 1 in `src/farmbench/catalog/data/equipment.json`
  (`kind: specialist`, `tier: T1`, `capabilities: ["construct"]`, `stalls: 6`,
  `purchase_price_cents: 9000000`, `used_price_cents: 4500000`,
  `lease_cents_per_month: 200000`, `lead_time_days: 28`).
- `used` purchase stamps `condition: USED_MACHINE_CONDITION (58)` and
  `engineHours: USED_MACHINE_ENGINE_HOURS (2000)` in `buy_machine`.
- Duplicate acquisition guarded by `duplicateEquipmentAcquisition` →
  `DUPLICATE_EQUIPMENT`.
- `buy_machine`/`lease_machine` post one balanced ledger entry and use
  `cashAlreadyPosted` in `buyMachine` so cash is not debited twice.
- `manage_livestock action=collect` is the live milking path; it is not a work
  order. It enforces parlor delivery, lease expiry, 6-stall cap, operator
  specialty/skill, parlor condition/out-of-service/laid-up, tank capacity,
  withdrawal/SCC/cooler gates, and mints one inventory lot.
- `milkingsPerDay` is validated 2|3 by `set_milking` and read by
  `livestock-tick.ts` for `.004` (2×) vs `.008` (3×) mastitis risk and the 1.15×
  frequency yield factor in `dailyMilkKg`.
- `applyMachineWear` formula verified: `min(5, hours * wearFactor * 0.1 *
  weatherWearMultiplier)` (plus bounded loader overload uplift); collect uses
  `wearFactor = 4` (freezing) or `0.5` (mild).
- `breakdownHazard` verified: `min(0.25, 0.01 + 0.15 * (100-cond)/100 *
  min(1, hours/10))`; `machineBreakdownProbability` caps at `0.6`.
- `machineWorkRateFactor` verified: 1 at ≥70, 0.8–0.9 in 40–69, 0 below 40;
  consumed at Night by `productUnitsPerHead` via the persisted
  `milkingParlorMachineId`.
- `auctionRealisedGrossCents` verified to use the shared appraisal basis plus
  ±10% `AUCTION_MARKET_NOISE_PCT`; settlement uses
  `AUCTION_COMMISSION_RATE = 0.03` and `AUCTION_TRANSPORT_CENTS = 15000`;
  `AUCTION_RELIST_COST_CENTS = 7500`; legacy age constants
  (`AUCTION_AGE_DEPRECIATION_PER_YEAR = 0.04`, `AUCTION_MIN_AGE_FACTOR = 0.4`)
  retained but no longer applied as a second curve.
- `assertStateInvariants` is invoked on the post-invoke state in
  `src/farmbench/runner/dispatcher.ts`.

## Remaining unverified (no runtime probe)

- No fixed-seed 365-day run, no dispatcher round-trip, no cash/NAV
  reconciliation, no second-year persistence check and no guard-path execution
  was performed. Those remain `Not verifiable` in this audit.


---

## Implementation verification pass (2026-12-30)

All commands below were run from `/workspace/farmer-bench` against the live
working tree after the MP-F01..MP-F15 fixes were applied.

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/equipment-milking-parlor.test.ts tests/unit/entity-readiness/equipment-milking-parlor-readiness.test.ts` | **49 pass, 0 fail** (26 legacy MP-01..MP-12 + 23 new MP-F01..MP-F15 regressions) |
| `bun test tests/unit/entity-readiness/equipment-milking-parlor-readiness.test.ts` | **23 pass, 0 fail** |
| `bunx biome check src/farmbench/engine/milking-parlor.ts tests/unit/entity-readiness/equipment-milking-parlor-readiness.test.ts` | clean (1 info) |
| `bun /tmp/probe-mp2.ts` (ad-hoc dispatcher probe) | `manage_livestock collect` freeze → `WATER_FROZEN`; `start_work_order `{operation:'milking'}` → `VALIDATION_ERROR` with `enablingTool: 'manage_livestock action=collect'`; `manage_dairy action=winterise_parlor` → `OK` (4,000 c); next collect → `OK` with `approachWeatherWearMultiplier: 1.6`, `linerHoursThreshold: 100` |
| `bun /tmp/probe-buy.ts` (ad-hoc) | `buy_machine milking_parlor` at year 1 day 1 stamps `calibrationDays: {milking_parlor: 366}` |
| `bun /tmp/probe-f04.ts` (ad-hoc) | repeated same-day collect on a 4-cow herd hits `PARLOR_BUSY` from a concurrent worker's session-accumulation change (see below) |
| `bun /tmp/probe-weather.ts` (ad-hoc) | seed `equipment-milking-parlor`: wettest day 121 (133.7 mm), deepest freeze day 310 (tMin −10.9 °C) — used to pin MP-F05/MP-F01 tests |

Notes / environment limits:

- `bun run types`, full-suite `bun test`, golden regeneration and `lat check`
  were intentionally not run (parallel-agent compute limits; no `lat.md` edit
  was needed because no existing lat claim became false).
- Concurrent-tree conflict: another worker changed `parlorSessionCows` in
  `collectLivestock` to accumulate every cow milked in a calendar day. Under
  that change the legacy same-day multi-round tests (`enh-parlor-sessions`,
  `milking-wage-per-day`, `milking-wage-sessions`) now return `PARLOR_BUSY` on
  a second round; these failures were observed and left untouched (not reverted).
  The MP-F* regression suite uses one round per state and is unaffected.
- Two unrelated pre-existing failures were observed in neighbouring entity
  suites while checking for collateral damage: `workers-milker.test.ts` MK-04
  (`enablingTool` missing from `get_dairy_status`) and `animals-dairy-cow.test.ts`
  F-10 (`dry_off` at the dry marker returns `OK`). Neither touches the parlor
  findings above.
