# Findings and fixes - infrastructure and automation

Severity scale: Critical (breaks economic validity or crashes an ordinary run),
High (material NAV/cash or harness fault), Medium (material but bounded), Low
(disclosure, consistency or narrow path). Every finding is source-verified
unless labelled otherwise; none was runtime-probed.

## Resolved since prior audit

The prior reports in this folder are **historical**. Each of their findings was
re-checked against current source:

- **F-14-01 - Medium - Still open.** `src/farmbench/engine/infrastructure-assets.ts#serviceDryer`
  still has no caller in `src/farmbench/**` (grep-verified), and
  `grain_dryer_controller` (`automation-profiles.ts#AUTOMATION_ASSET_KINDS`)
  still cannot restore a failed dryer. No new gate closes it.
- **F-14-02 - Low - Still open.** `src/farmbench/engine/shop.ts#maintenanceDue`
  still computes `overdue: asset.dueDay < state.clock.day` (year-blind), while
  `src/farmbench/engine/infrastructure-service.ts#infrastructureOverdueDays`
  uses absolute days and the last-inspection year. `observe-views.ts` already
  uses the absolute-day authority in its asset rows, so the two reads still
  can disagree.
- **F-14-03 - Low - Still open, partially mitigated.** `src/farmbench/engine/power-system.ts#powerAvailable`
  still returns true while `gridUp`, regardless of `installedAutomationLoadKw`.
  Mitigation now present: `get_automation_status` publishes `totalLoadKw`,
  `backupCapacityKw` and `loadWithinBackup`, and `get_power_status` publishes
  `lowReserveAlert`; no warning fires before an outage.

## Open findings

### F-14-04 - Critical - Structure build mints NAV and a repeatable cash margin

- File/symbol: `src/farmbench/tools/registry/structures.ts#structuresToolEntries`
  (`build_structure`), consuming `src/farmbench/engine/infrastructure-assets.ts#STRUCTURE_BUILD_SPECS`,
  `#FLOWER_COOLER_BUILD_SPEC` and `src/farmbench/engine/infrastructure-service.ts#infrastructureRegistrationCostCents`;
  sale side `structures.ts#structureSaleGrossCents` + `src/farmbench/engine/machinery.ts#auctionSettlement`.
- Published numbers (source-verified): barn cost 2,000,000 / resale 2,500,000;
  machine shed 1,600,000 / 2,000,000; flower cooler 400,000 / 500,000;
  hopper bin 475,000 per 1,000 bu (bin band midpoint) / 800,000 per 1,000 bu.
- Caller chain: `build_structure` -> `buildFixedStructure`/`buildGrainBinStructure`/`buildFlowerCoolerStructure`
  -> `state.structures` (resale basis) -> `computeNav` prices `structureNavBasisCents`
  -> `sell_structure` (occupancy/lien gates) -> `auctionSettlement` (3% commission,
  15,000c transport) -> cash.
- Persisted before/after: cash −cost, `structures` +resale; after sale cash
  +proceeds, structure removed. No once key is needed because each cycle
  removes the id and can be repeated.
- Ledger/NAV effect: build raises NAV by `resale − cost` (barn +500,000; hopper
  +325,000 per 1,000 bu); build-then-sell returns a positive cash margin
  (barn ≈ +410,000; hopper ≈ +286,000) with no risk.
- Evidence class: source-verified.
- Exact fix: price every buildable structure so `fullResaleValueCents <= costCents`
  (e.g. resale = cost × the used-equipment haircut used elsewhere, or set cost
  from the published resale table), and add a scorer-level assert that a
  build+sell round trip cannot increase cash or NAV. Apply the same rule to
  `FLOWER_COOLER_BUILD_SPEC` and the hopper-bin per-bushel pair.
- Regressions:
  - Negative: `build_structure {structureKind:'barn',sqFt:2000}` then
    `sell_structure {structureId:'barn'}` -> cash after <= cash before and
    `get_nav_breakdown` shows no increase.
  - Positive: a damaged opening barn repaired with `repair_structure` still
    raises its quote by the restored condition but never above the build cost.

### F-14-05 - High - Selling a built bin/cooler orphans its infrastructure asset and breaks a rebuild

- File/symbol: `src/farmbench/tools/registry/structures.ts#sell_structure`
  filters `state.structures` only; the linked asset is created by
  `src/farmbench/engine/infrastructure-assets.ts#buildGrainBinStructure`
  (`assetId: 'grain-bin-hopper'`) and `#buildFlowerCoolerStructure`
  (`assetId: 'flower_cooler_asset'`), and priced by
  `src/farmbench/engine/scoring-nav-helpers.ts#infrastructureAssetNavValueCents`
  inside `structures`.
- Caller chain: `build_structure grain_bin_hopper` -> asset added -> `sell_structure`
  -> structure removed, asset kept -> a second `build_structure grain_bin_hopper`
  calls `addInfrastructureAsset` with the same id, which throws
  `RangeError: duplicate infrastructure asset grain-bin-hopper`; `tools/tool-codes.ts#classifyToolError`
  classifies an unexpected `RangeError` as `HARNESS_ERROR`.
- Persisted before/after: after the sale `extendedSystems.infrastructure.assets`
  still contains the asset (condition-priced), `structures` no longer contains
  the structure, and cash received the proceeds.
- Ledger/NAV effect: NAV keeps `basis × condition` for an asset whose capital
  was recovered; a rebuild attempt fails.
- Evidence class: source-verified.
- Exact fix: in `sell_structure`, remove any infrastructure asset whose id is
  the structure's `infrastructureAssetId` (or `${structureId}_asset`) and clear
  its failure stamps; alternatively make `buildGrainBinStructure`/`buildFlowerCoolerStructure`
  reuse an existing matching asset instead of throwing.
- Regressions:
  - Negative: build hopper -> sell -> `get_infrastructure_status` must not list
    `grain-bin-hopper`; a second build must return `OK`, not `HARNESS_ERROR`.
  - Positive: selling an opening bin with no linked asset still works and keeps
    the unrelated `grain_bin`/`silo` assets.

### F-14-06 - Medium - Backup power costs 100,000c or 2,800,000c for the same capacity

- File/symbol: `src/farmbench/tools/registry/infrastructure.ts#register_infrastructure_asset`
  (kind `generator`, cost `infrastructureRegistrationCostCents('generator')` =
  100,000) -> `installGenerator(20 kW, 100 L, autoTransfer: true)`; versus
  `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_PROFILES.generator_auto_transfer`
  (2,800,000c, 20 kW, 200 L) bought through `operations.ts#buy_automation`.
- Caller chain: registration -> `addInfrastructureAsset` -> `installGenerator`
  -> `PowerState.generatorKw/generatorFuelL/autoTransfer`.
- Persisted before/after: +20 kW and +100 L for 100,000c, plus a `generator`
  asset that also earns `generatorInfrastructureFactor` gating.
- Ledger/NAV effect: capital debit 100,000 vs 2,800,000 for the same backup
  capacity; NAV carries the registered asset at its registration basis.
- Evidence class: source-verified.
- Exact fix: give the infrastructure `generator` registration the calibrated
  generator capital cost (and a fuel reserve priced from diesel), or remove the
  `installGenerator` side effect from registration so only the automation asset
  installs capacity; publish one generator price table read by both.
- Regressions:
  - Negative: registering a generator then `get_power_status` must not show 20 kW
    for 100,000c if the published generator capital is 2,800,000c.
  - Positive: a registered generator still gates through `generatorInfrastructureFactor`
    and burns fuel on a carried outage.

### F-14-07 - Medium - Failed fence/gate does not reach predation, escape or the perimeter structure

- File/symbol: `src/farmbench/engine/predation.ts#predationRisk` reads
  `herd.predation` controls/guardians/bedding/carcasses and (via `state`) only
  `assignedGuardianReduction`; it reads no infrastructure. `src/farmbench/engine/scenario.ts#STRUCTURES`
  defines `perimeter_fence` as a plain structure with no asset link.
  `animal_escape` exists only as a reportable emergency kind
  (`emergency-response.ts`) and a community incident kind.
- Caller chain: fence/gate failure -> `farm-security.ts#theftExposureFactor`
  and `housing.ts#validatePastureAssignment` only; the Night predation draw
  (`advancePredationNight`) ignores it.
- Persisted before/after: asset `failed: true`; no livestock safety or escape
  state changes.
- Ledger/NAV effect: no liability or head loss from the failed enclosure until
  an agent voluntarily reports an incident.
- Evidence class: source-verified.
- Exact fix: multiply `predationRisk` by a failed-enclosure factor derived from
  `infrastructureKindFactor(state,'fence'|'gate')`, and open a bounded
  `animal_escape` incident (or a pasture-assignment refusal already present)
  when a perimeter asset fails with livestock present; link `perimeter_fence`
  to a `fence` asset.
- Regressions:
  - Negative: fail the fence asset with a herd on pasture -> `predationRisk`
    rises and an escape/incident record appears without the agent reporting it.
  - Positive: repair the fence -> risk returns to the baseline and no new
    incident is opened.

### F-14-08 - Low - Conventional milking and cooling are not power-gated

- File/symbol: `src/farmbench/engine/dairy-operations.ts` and the livestock collect path contain no `powerAvailable` read; only the `robotic_milker` automation asset is gated by `automation.ts#runNightAutomations`.
- Caller chain: grid outage -> `powerAvailable` false -> automation pauses, but a parlor milk/collect call still runs.
- Persisted before/after: no milk/cooling state change on outage outside automation.
- Ledger/NAV effect: milk revenue continues through an outage that would stop a real parlor.
- Evidence class: source-verified.
- Exact fix: gate the parlor collect and bulk-tank cooling on `powerAvailable` (or a generator-backed subset), naming `refuel_generator`/`buy_automation`.
- Regressions: Negative: outage with no generator -> collect refused; Positive: usable generator -> collect allowed.

### F-14-09 - Low - The sensor outage seam has no producer

- File/symbol: `src/farmbench/engine/state/sensing-state.ts` declares `outageUntilYearIndex/Day`; `sensor-irrigation.ts#moistureNoiseMultiplier` reads it and `invariants-sensing-marketing-water.ts` validates it, but no writer exists anywhere in `src/farmbench/**` (grep-verified).
- Caller chain: none.
- Persisted before/after: the field can never become set.
- Ledger/NAV effect: none.
- Evidence class: source-verified.
- Exact fix: either remove the read/fields or add a seeded outage writer (e.g. storm or station-failure Night) and expose it in `get_sensors`.
- Regressions: Negative: a sensor with an outage stamp is skipped by advice; Positive: after the outage date it contributes again.

### F-14-10 - Low - Succession transfer state has no writer or tool

- File/symbol: `src/farmbench/engine/infrastructure-assets.ts#SuccessionTransferState`
  and `#assertInfrastructureState` validate it, but no tool or engine pass writes `state.succession`/`extendedSystems.successionTransfer` (grep-verified).
- Caller chain: none.
- Persisted before/after: the seam is always absent.
- Ledger/NAV effect: none.
- Evidence class: source-verified.
- Exact fix: either implement the succession transfer tool that moves parcels/leases/obligations with an estate cost, or delete the dormant seam so it is not mistaken for a transfer bypass.
- Regressions: Negative: a transfer cannot erase infrastructure failure stamps; Positive: a valid transfer keeps the stamps and posts the estate cost once.

### F-14-11 - Low - `refuel_generator` does not draw the yard diesel supply and has no tank cap

- File/symbol: `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`
  (`refuel_generator`, order 59.99): it prices `fuelDeliveryCostCents(litres)`,
  posts `fuel_expense`/`cash`, and adds `power.generatorFuelL + litres`. The
  description says "from the yard diesel supply", but no yard tank or diesel lot
  is read or debited, and there is no generator tank capacity.
- Caller chain: tool -> `PowerState.generatorFuelL`.
- Persisted before/after: fuel rises without an inventory decrease; repeated calls can exceed any physical tank.
- Ledger/NAV effect: fuel expense is real, but the asset side is minted from nothing.
- Evidence class: source-verified.
- Exact fix: debit the yard tank/diesel lot through the existing lot exit gate, cap the generator tank, and refuse when the yard supply is short.
- Regressions: Negative: empty yard tank -> refusal; Positive: 100 L in yard -> generator fuel +100 and yard −100.

### F-14-12 - Low - `setDrainageBlocked` reports a block without writing state

- File/symbol: `src/farmbench/engine/water-operations.ts#setDrainageBlocked` returns the input `state` with `data.outletBlocked`; the persisted write is done separately by `tile-drainage.ts#setOutletBlocked` in `tools/registry/water-operations.ts` (line 325).
- Caller chain: tool validates with `setDrainageBlocked`, then writes with `setOutletBlocked`.
- Persisted before/after: only the second helper persists.
- Ledger/NAV effect: none while the tool keeps both calls; a future caller of the named helper alone would report a block that never happened.
- Evidence class: source-verified.
- Exact fix: make `setDrainageBlocked` return the field-mutated state (delegate to `setOutletBlocked`) and delete the duplicate call site.
- Regressions: Negative: calling only `setDrainageBlocked` must change `field.drainage.outletBlocked`; Positive: the tool result still reports the same value.

### F-14-13 - Low - Barn housing loss reads structures only, despite its comment

- File/symbol: `src/farmbench/engine/infrastructure-assets.ts#barnCapacityLossHead`
  filters `state.structures` with `id === 'barn'` and `condition <= STRUCTURE_FAILED_CONDITION_PCT`;
  the doc comment claims it is "combined with `Math.max` against infrastructure assets".
  A failed `barn` infrastructure asset therefore removes no housing head.
- Caller chain: housing capacity at move time.
- Persisted before/after: herd capacity unchanged by an infrastructure barn failure.
- Ledger/NAV effect: none.
- Evidence class: source-verified.
- Exact fix: either implement the stated combination over `infrastructure` barn assets or correct the comment and route barn failures through the structure.
- Regressions: Negative: a failed infrastructure barn reduces capacity by the published head; Positive: a healthy one does not.

### F-14-14 - Low - Automation labour upkeep posts without a once key

- File/symbol: `src/farmbench/engine/automation.ts#chargeAutomationLabourNight` posts `custom_work`/`cash` every Night with no ledger once key or day stamp (the annual maintenance beside it is stamped).
- Caller chain: `runNightAutomations` on every Night tick.
- Persisted before/after: one posting per normal Night; a re-executed Night from a restored snapshot would post the same cost again.
- Ledger/NAV effect: duplicate expense and cash debit under replay.
- Evidence class: source-verified.
- Exact fix: post through `postLedgerEntry(..., onceKey)` keyed `automation-labour:<yearIndex>:<day>`.
- Regressions: Negative: replaying the same Night posts once (`hasLedgerOnceKey` true); Positive: the next Night posts again.
