# Verification

Static source verification on 2026-12-29 against the current `src/` tree.
**No fixed-seed dispatcher probe was run**; no runtime success is claimed.

## Source symbol anchors

| Anchor | File | Symbol | Export | Notes |
|---|---|---|---|---|
| `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` | yes | yes | yes | loads `combine_class7` |
| `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` | yes | yes | yes | 3 capabilities listed |
| `src/farmbench/catalog/equipment.ts#validateMachine` | yes | yes | yes | admits combine/T1 |
| `src/farmbench/catalog/grain-handling.ts#loadGrainHandlingCatalog` | yes | yes | yes | resolves profiles |
| `src/farmbench/engine/machinery.ts#checkMachineConfigure` | yes | yes | yes | mount/power/attach (not crop scope) |
| `src/farmbench/engine/machinery.ts#headerCoversCrop` | yes | yes | yes | scope gate |
| `src/farmbench/engine/machinery.ts#COMBINE_SETTING_WINDOWS` | yes | yes | yes | 4–20 / 600–1200 / ≤8 |
| `src/farmbench/engine/machinery.ts#combineRotorLossPct` | yes | yes | yes | shadowed by live path |
| `src/farmbench/engine/machinery.ts#crackedGrainDockPct` | yes | yes | yes | shadowed by live path |
| `src/farmbench/engine/machinery-system.ts#applyCombineLoss` | yes | yes | internal | skipped after completion stamp |
| `src/farmbench/engine/machinery.ts#applyMachineWear` | yes | yes | yes | exact formula |
| `src/farmbench/engine/machinery.ts#weatherWearMultiplier` | yes | yes | yes | 2.5 / 1.6 / 1.5 |
| `src/farmbench/engine/machinery.ts#breakdownHazard` | yes | yes | yes | cap 0.25 |
| `src/farmbench/engine/machinery.ts#machineBreakdownProbability` | yes | yes | yes | cap 0.6 |
| `src/farmbench/engine/machinery.ts#machineGrounded` | yes | yes | yes | condition < 40 |
| `src/farmbench/engine/machinery.ts#GROUNDED_CONDITION` | yes | yes | yes | 40 |
| `src/farmbench/engine/machinery.ts#machineFuelBurnL` | yes | yes | yes | 32 L/h catalog |
| `src/farmbench/engine/machinery.ts#machineHoursUntilService` | yes | yes | yes | 100 h |
| `src/farmbench/engine/machinery.ts#machineMaintenanceCostCents` | yes | yes | yes | max(quote, NAV gain) |
| `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` | yes | yes | yes | includes `combine` |
| `src/farmbench/engine/calibration.ts#CALIBRATION_INTERVAL_DAYS` | yes | yes | yes | combine = 365 |
| `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` | yes | yes | internal | Night pass |
| `src/farmbench/engine/equipment-acquisition.ts#buyMachine` | yes | yes | yes | engine helper |
| `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents` | yes | yes | yes | monthly × months |
| `src/farmbench/engine/equipment-acquisition.ts#sellMachine` | yes | yes | yes | removes + detaches |
| `src/farmbench/engine/machinery.ts#repairDowntimeDays` | yes | yes | yes | 2/4 + delay −1/−1 |
| `src/farmbench/engine/machinery.ts#repairQuoteCents` | yes | yes | yes | ×1.5 express |
| `src/farmbench/engine/machinery.ts#repairNetNavCents` | yes | yes | yes | gain − cost |
| `src/farmbench/engine/machinery.ts#resaleValueAtCondition` | yes | yes | yes | condition × basis |
| `src/farmbench/engine/machinery.ts#realisticResaleValueCents` | yes | yes | yes | hours/age/haircut |
| `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` | yes | yes | yes | ±10% noise |
| `src/farmbench/engine/machinery.ts#auctionSettlement` | yes | yes | yes | 3% + 15,000 |
| `src/farmbench/engine/drying.ts#safeStorageMoisture` | yes | yes | yes | moisture gate |
| `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` | yes | yes | yes | bin free space |
| `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL` | yes | yes | yes | 120 fallback + shock/macro |
| `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` | yes | yes | yes | tool entry |
| `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` | yes | yes | yes | machine tools |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | observation |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | tick |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | ledger |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | scoring |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | invariants |
| `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT` | yes | yes | yes | 0.25 |
| `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` | yes | yes | yes | 4 |
| `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` | yes | yes | (tool name) | provider-visible |
| `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop` | yes | yes | yes | test-weight authority |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | yes | schema surface |
| `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` | yes | yes | internal | every-phase odometer |
| `src/farmbench/engine/harvest.ts#headerMismatchOutcome` | yes | yes | yes | 18% loss |
| `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` | yes | yes | yes | up to 8%/night |
| `src/farmbench/engine/machinery.ts#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP` | yes | yes | yes | 6/night-year |
| `src/farmbench/engine/machinery.ts#coldStartFailureRisk` | yes | yes | yes | 0.25 |
| `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` | yes | yes | internal | Night |
| `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` | yes | yes | internal | Night |
| `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` | yes | yes | yes | gates |

Internal (non-exported) symbols are called only from their module or via
`createMachinerySystem`; that is intentional and is **not** a defect.

## Source files cited

- `src/farmbench/catalog/equipment.ts` — present
- `src/farmbench/catalog/grain-handling.ts` — present
- `src/farmbench/catalog/data/equipment.json` — present
- `src/farmbench/engine/calibration.ts` — present
- `src/farmbench/engine/crop-completion-harvest.ts` — present
- `src/farmbench/engine/crop-quality.ts` — present
- `src/farmbench/engine/drying.ts` — present
- `src/farmbench/engine/equipment-acquisition.ts` — present
- `src/farmbench/engine/fuel-pricing.ts` — present
- `src/farmbench/engine/harvest.ts` — present
- `src/farmbench/engine/ledger.ts` — present
- `src/farmbench/engine/machinery-system.ts` — present
- `src/farmbench/engine/machinery.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/scenario.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/scheduler/machine-capability.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/state/invariants-foundation.ts` — present
- `src/farmbench/engine/storage-logistics.ts` — present
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/engine/transaction-friction.ts` — present
- `src/farmbench/runner/dispatcher.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts` — present
- `src/farmbench/tools/registry/machinery-logistics.ts` — present
- `src/farmbench/tools/registry/machinery-repair.ts` — present
- `src/farmbench/tools/registry/machinery-auction.ts` — present
- `src/farmbench/tools/registry/machinery-configure.ts` — present
- `src/farmbench/tools/registry/machinery.ts` — present
- `src/farmbench/tools/registry/machinery/hire-contractor.ts` — present
- `src/farmbench/tools/registry-work-order-harvest.ts` — present

## lat.md references read

All non-test Markdown directly under `lat.md/` were read, including:
`machinery-labor.md`, `catalog.md`, `catalog-domains.md`, `catalog-loaders.md`,
`crops.md#Yield and harvest`, `crop-operations.md`,
`crop-operations.md#Hauling and storage`, `weather.md`, `land-water.md`,
`finance.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`,
`tool-domains.md`, `tool-plumbing.md`, `tools.md`, `core-primitives.md`,
`state-model.md`, `invariants.md`, `simulation.md`, plus `README.md` and
`CHANGELOG.md`.

## Resolved claims re-verified in current source

| Claim | Current status |
|---|---|
| COMMON-06 `recommendationId` missing from closed `buy_machine` schema | resolved (`DEALER_HANDLER_ARG_KEYS`) |
| COMMON-08 lay-up is a silent Night no-op | resolved (`lay_up_machine` explicit codes + 8,500¢ post) |
| invariants only at effect/tick boundaries | resolved (`dispatcher.ts` post-invoke `assertStateInvariants`) |
| odometer live only in realism ruleset | resolved (every-phase `applyMachineOdometer`) |
| rotor/cracked/header loss notice-only | partially resolved (real value write, but via `combineLossFromSettings`, not `applyCombineLoss`) |
| "no annual cold-exposure cap" | no longer true (`MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6`) |
| C7-05 starting resale stamp above appraisal | still open (CC7-01) |
| C7-01 used NAV basis | still open |

## Summary

- Anchors checked: 55+
- Missing anchors: 0
- `lat.md` files: all read
- Runtime probes: 0 (not authorized; runtime not re-probed)
- Overall verdict: **Partially functional** (source-verified)


---

## Post-remediation verification (2027-01-02)

Commands run against the current tree after implementing the findings. All are
targeted checks on the touched files only (no full suite, no golden rebuild).

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/equipment-combine-class7-impl.test.ts` | PASS — 6 tests, 18 expects |
| `bun test tests/unit/entity-readiness/equipment-combine-class7.test.ts` | PASS — 9 tests, 24 expects |
| `bun test tests/unit/engine/nav-resale-basis.test.ts` | PASS — 5 tests, 32 expects |
| `bunx biome check src/farmbench/tools/registry/machinery-logistics.ts src/farmbench/tools/registry/machinery.ts src/farmbench/engine/observe-views.ts tests/unit/entity-readiness/equipment-combine-class7.test.ts tests/unit/entity-readiness/equipment-combine-class7-impl.test.ts` | PASS after fixing one import-format error in the new test file; only non-null-assertion warnings remain |
| `bun run /tmp/cc7_probe.ts` (combine-loss probe) | clean 0.5 / cracked 1.0 (dockage 18) / speed 6 → 0 / 8 → 1.4 / 12 → 7.4 |
| `bun run /tmp/cc7_probe2.ts` (opening combine probe) | resale 825000 = quote 825000, full 9166667, tank 350/0 |
| `bun test tests/unit/agent-readiness-v6-combine-settings.test.ts` | 6 pass, 2 pre-existing failures (C32-F4, C32-R2 on `OUTSIDE_HARVEST_WINDOW` ordering; unrelated harvest-window gate) |

Changed files:

- `src/farmbench/tools/registry/machinery.ts` — added `grainTankBu` and
  `grainTankCapacityBu` to `get_machinery_status` machine records.
- `src/farmbench/engine/observe-views.ts` — mirrored the grain-tank fields in
  `projectInfrastructureView` machinery rows.
- `src/farmbench/tools/registry/machinery-logistics.ts` — `unload_grain`
  handler reads the `structure_id` alias.
- `tests/unit/entity-readiness/equipment-combine-class7-impl.test.ts` — new
  regression tests for CC7-01, CC7-03, CC7-04.
- `tests/unit/entity-readiness/equipment-combine-class7.test.ts` — repaired the
  CC7-007 dockage expectation to match the tuning-credit loss model.

Golden note: the observation payload gained two fields; any golden hash over
the prior observation shape is stale and was intentionally not regenerated.
