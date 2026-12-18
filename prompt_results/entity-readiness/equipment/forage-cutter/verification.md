# Verification — The forage cutter/mower (`forage_cutter`)

## What was verified

This is a **source-only audit** of the current codebase. Every material claim is labelled:

| Class | Meaning | Used here for |
|---|---|---|
| **source-verified** | Read from current `src/` symbols | registry entries, handlers, engine math, gates, constants, wiring |
| **committed-artifact** | Checked-in catalog data / docs | `equipment.json` literals, published constants, design docs |
| **runtime-probed** | Executed run output | **nothing** in this pack |
| **historical** | Earlier audit / changelog statement only | prior finding IDs and the post-remediation notes |

No `bun test`, no full check chain, no live model provider, and no fixed-seed dispatcher probe were run. The prompt's optional fixed-seed dispatcher probe was **skipped** (no explicit operator authorization), so runtime behavior was **not re-probed**. Static source proofs can establish registration, wiring and arithmetic, but cannot prove that a dispatcher path succeeds.

## Declared persona (not executed)

| Field | Value |
|---|---|
| Seed | 42 (fixed; deliberately not seed 1) |
| Ruleset | standard |
| Opening scenario | Shipped default farm: `utility_tractor_75` (75 hp, condition 65) and the opening fleet; no `forage_cutter` present |
| Horizon | 365 days / one crop year / four phases per day |
| Runtime evidence | None collected under this persona |

## Source and corpus inspected

Shared corpus (read once for this session, per prompt section 1): all non-test Markdown directly under `lat.md/` (notably `machinery-labor.md`, `scheduler.md`, `crops.md` incl. `Forage enterprise`, `crop-operations.md`, `weather.md`, `land-water.md`, `finance.md`, `events-markets.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`), plus root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not used to establish status.

Pack-specific source inspected (all source-verified):

- `src/farmbench/catalog/data/equipment.json` (`forage_cutter` row; opening fleet)
- `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog`, `#EQUIPMENT_OPERATIONS`, `#MachineSchema`, `#assertNoOrphanImplements`, `#assertOperationCoverage`
- `src/farmbench/engine/equipment-acquisition.ts#buyMachine`, `#sellMachine`, `#leaseMachineCostCents`, `#machineTierAllowedFor`
- `src/farmbench/engine/machinery.ts`: `#weatherWearMultiplier`, `#applyMachineWear`, `#breakdownHazard`, `#machineBreakdownProbability`, `#machineWorkRateFactor`, `#machineGrounded`, `#machineHoursUntilService`, `#machineServiceOverdue`, `#checkMachineConfigure`, `#headerCoversCrop`, `#repairPartsDelayDays`, `#repairDowntimeDays`, `#repairQuoteCents`, `#machineRepairQuote`, `#resaleValueAtCondition`, `#realisticResaleValueCents`, `#machineSaleQuoteCents`, `#auctionRealisedGrossCents`, `#auctionSettlement`, `#machineFuelBurnL`, `#coldStartFailureRisk`, `#machineColdExposureLossPct`, `#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`, `#COLD_WEAR_MULTIPLIER`, `#COLD_START_UPSET_PCT`
- `src/farmbench/engine/machinery-system.ts`: `#createMachinerySystem`, `#applyCalibrationConsequences`, `#applyMachineOdometer`, `#applyMachineLayUp`, `#applyMachineColdExposure`, `#runScheduledMaintenance`, `#completeReadyRepairs`
- `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS`, `#MowerSettings`, `#mowerCutQualityLossPct`
- `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`, `#harvestImplementCoversCrop`
- `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (buy/lease/order guards), `machinery-repair.ts#repairToolEntries`, `machinery-auction.ts#auctionToolEntries`, `machinery-logistics.ts#calibrateToolEntry/#refuelToolEntry/#layUpToolEntry/#unLayUpToolEntry/#drawMachineFromLayupToolEntry`, `machinery-configure.ts#configureMachineToolEntry`
- `src/farmbench/tools/registry-work-order-forage.ts`, `registry-work-order-harvest.ts`, `registry-work-order-activation.ts`, `registry-work-orders.ts#createOperationWorkOrder`
- `src/farmbench/engine/forage.ts#FORAGE_CROPS`, `#baleForage`, `#applyForageWorkOrderCompletion`, `#forageCutWindow`, `#projectForageWindrows`, `#forageAlerts`, `#advanceForageNight`
- `src/farmbench/engine/harvest.ts#foragePriceFactor`, `#FORAGE_EARLY_PREMIUM`, `#forageGradeAfterRain`
- `src/farmbench/engine/intercropping.ts#terminateIntercrop`, `crop-operations.ts#applyFieldOperationCompletion/#machinePhysicsForOrder`
- `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable`, `fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS/#DIESEL_PRICE_CENTS_PER_L/#FUEL_DELIVERY_FEE_CENTS_PER_L`
- `src/farmbench/engine/observe.ts#buildObservation`, `observe-alerts.ts`, `scoring.ts#scoreFarmRun`
- `src/farmbench/tools/registry.ts#TOOL_REGISTRY/#TOOL_BY_NAME/#providerVisibleTools/#exportToolSchemas`, `input-schema-fallbacks.ts#fallbackArgKeysFor`, `registry-types.ts#TOOL_ARG_ALIASES/#normalizeToolArgKeys`, `runner/dispatcher.ts#invokeToolCore` (post-invoke `assertStateInvariants`, line 1620)

## Probes

None. The optional fixed-seed public-dispatcher probe was not authorized and was skipped; runtime behavior is not re-probed anywhere in this pack.

## Limits

- Source inspection proves registration, wiring, arithmetic and gate presence; it cannot prove a seeded dispatcher path succeeds, that state survives a live 365-day run, or that the cutter is profitable under any seed.
- Economic figures (used NAV ≈ 261,000¢, 1.08 premium, 0.85 rain haircut, 3% + 15,000¢ auction fees) are source-derived arithmetic, not observed outcomes.
- The prior report in this folder was treated as a historical lead only; current findings were derived from current source.

## Resolved since prior audit

Verified directly in current source; **not re-reported as open**:

- **COMMON-06** — `recommendationId` is admitted by `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` (`DEALER_HANDLER_ARG_KEYS.buy_machine`, line 1367) and `recommendation_id → recommendationId` is normalized in `registry-types.ts#TOOL_ARG_ALIASES` (line 313).
- **COMMON-08** — `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` is provider-visible with explicit `NO_COVERED_STORAGE`/`SHED_FAILED`/`SHED_FULL` codes and posts one 8,500¢ `repairs`/`cash` line (lines 1517–1689).
- **Post-invoke invariants** — `src/farmbench/runner/dispatcher.ts#invokeToolCore` calls `assertStateInvariants(nextState)` at line 1620 after every mutation.
- **F-EQ-02** — `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` is called unconditionally at line 671 on every phase in every ruleset.
- **COMMON-03 alias / lead-window refusal / CROP_SCOPE_MISMATCH activation gate** — aliases normalized at invoke; `LEAD_TIME_EXCEEDS_HORIZON` and `LEAD_TIME_AFTER_PLANTING_WINDOW` at buy time (machinery.ts 894–901, 970–985); `CROP_SCOPE_MISMATCH` in `machineCapabilityVerdict` (machine-capability.ts 520–559) and at activation (registry-work-order-activation.ts 1422).
- **FG-COLD-CAP** — capped at 6 charged nights per machine-year (`MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`, early return at machinery-system.ts 2643); nightly loss still ≤ 8%.
- **FG-USED-NAV** — buy stamps `resaleValueCents` with `realisticResaleValueCents` at mint (machinery.ts 1175–1195), so used NAV no longer falls after acquisition; the residual haircut is intentional.

## Evidence-class summary

| Class | Used for |
|---|---|
| source-verified | registry entries, handlers, engine math, gates, scheduler/Night wiring, observations, invariants |
| committed-artifact | `equipment.json` literals, opening fleet, published `lat.md` design intent |
| runtime-probed | nothing |
| historical | prior finding IDs and the prompt's post-remediation notes |

Back to the [pack index](README.md).
