# Findings and fixes - loaders and attachments

Severities: Critical / High / Medium / Low. Every finding is source-verified unless marked otherwise; the only historical rows are the prior-audit entries below. No runtime probe was authorized, so no finding rests on a fresh run.

## Resolved since prior audit

Prior reports in this folder (Dec 16) are historical leads, re-checked against current `src/farmbench/**`.

| Prior finding | Status | Current evidence |
|---|---|---|
| Prior F-09-01 "Medium - Catalog `suitableConstructTasks` is not the suitability authority" | **Still open** | `constructAttachmentGate` still reads `ATTACHMENT_CONSTRUCT_SUITABILITY` (`application-constraints.ts` lines 1972-2008); the catalog field is parsed at `catalog/equipment.ts` lines 131-136 and read nowhere. Current id F-09-A06. No implementing symbol closed it. |
| Prior F-09-02 "Low - Overload wear uplift is unreachable on an allowed order" | **Still open, aggravated** | `constructAttachmentGate` refuses `actualLoadT > ratedLoadT` (lines 2023-2034), and no live `applyMachineWear` caller passes `loadT`/`ratedLoadT` (`machinery-system.ts` lines 497, 518). Current id F-09-A01. |
| Prior F-09-03 "Low - Loader and attachments are non-opening" | **Still true; not a defect** | `equipment.json` `starting_fleet` has no loader-family id. Disclosed only; no fix required. |

No prior finding is resolved by a new gate in the current source, so none is marked resolved.

## Open findings

### F-09-A01 - High - Loader suitability, overload and operator-safety gate is caller-opt-in and unreachable from work orders

- File/symbol: `src/farmbench/engine/application-constraints.ts#constructAttachmentGate`, `#loaderOverloadWearUpliftPct`, `#loaderTipHazardPct`, `#loaderHazardFires`; `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` lines 428-519; `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` lines 193-204, 348-379; `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` lines 864-894.
- Caller chain: `configure_machine` -> `checkMachineConfigure` -> `constructAttachmentGate` only when `subTask` (or an `operation` literal named grade/dig/lift/carry) is supplied. The generated provider schema for `configure_machine` does not declare `subTask`, `actualLoadT` or `misuseOverride` (`input-schema-fallbacks.json` has 44 keys for the tool; only `attachmentId`, `machineId`, `operation` and `tyrePressureKpa` are relevant here), and the closed machinery validation schema rejects undeclared keys, so an agent can reach the suitability refusal only by passing `operation: "grade"` - which then also fails the capability check (`implement cannot perform grade`) because no loader-family row publishes a `grade` capability. Overload and priced misuse are unreachable from the public surface. Work order -> `machineCapabilityVerdict` -> loader branch guarded by `constructEffect?.subTask !== undefined`; `createOperationWorkOrder` never stamps `subTask`, and `start_work_order` has no `subTask`/`actualLoadT` keys either.
- Before/after: before, a loader order with forks and an uncertified operator is accepted by the ordinary capability gate; after (intended), it should be refused or priced. Actual: no state change, no uplift; `loaderHazardFires` is never called, `loaderReturnToService` and the incident constants have no consumer.
- Ledger/NAV effect: none - the intended +25% misuse hours and overload wear never post; tip-hazard injury liability never posts.
- Severity: High (the loader-specific safety consequence layer is effectively absent from the order path).
- Exact fix: declare `subTask`, `actualLoadT` and `misuseOverride` on the `configure_machine` schema; derive `subTask` and `actualLoadT` in `createOperationWorkOrder` from the bound attachment and planned work (never from the caller), stamp them on `construct_structure`/`construct_infrastructure` effects; pass `order.actualLoadT`/`ratedLoadT` into `applyMachineWear` in `machinery-system.ts`; move `loaderOperatorSafetyGate` and the `loaderHazardFires` roll into `activateOperationWorkOrder` and the dispatch pause path; charge `CONSTRUCT_MISUSE_HOURS_UPLIFT_PCT` as extra order hours or wear.
- Regressions:
  - Positive: forks on a `dig` order -> refused or priced +25% hours that appears in the order's `lastProgressHours`/wear ledger.
  - Negative: bucket on `dig` with a trained operator -> accepted with no uplift.
  - Negative: untrained hired hand on a loader order -> `LOADER_TRAINING_REQUIRED` before binding.

### F-09-A02 - High - Bucket, blade and forks are stamped with their own 70 L fuel tanks and engine/service clocks

- File/symbol: `src/farmbench/tools/registry/machinery.ts#loaderFuelStamp` lines 136-151 (applied at acquisition lines 1227-1228 and 1872-1873); `src/farmbench/engine/machinery.ts#applyMachineWear` lines 265-295 (`engineHours` always increments); `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` lines 246-305 (fuel/cold-start gates on the bound unit) and 634-715 (service/grounding gates on a separately inventoried attachment).
- Caller chain: `buy_machine`/lease -> `loaderFuelStamp` for every catalog row with `kind: loader` -> attachment gets `fuelCapacityL: 70`, `fuelTankL: 70`, `winterDiesel: false`; machinery wear pass -> attachment `engineHours` grows -> `machineServiceOverdue` eventually blocks the order -> `runScheduledMaintenance` services it.
- Before/after: the prompt and catalog say the attachments have no on-board fuel (`fuel_capacity_l: null`) and burn through the loader. Actual: each attachment is a separate refuelable, cold-start-gated, serviceable power unit. After the first worked tick its `engineHours` is non-null.
- Ledger/NAV effect: each attachment can be refuelled independently (fuel debit), serviced independently (repairs/cash), and its resale is aged by those hours; the loader's own fuel/wear path is duplicated three times.
- Severity: High.
- Exact fix: apply `loaderFuelStamp` only when `equipment.id === 'skid_loader'` (or only for a catalog row with a positive `fuel_capacity_l`); for `kind: loader` attachments return `{}`. In `applyMachineWear`, only increment `engineHours`/service clocks for the bound power unit, not for the working attachment.
- Regressions:
  - Positive: buy the bucket; its record has no `fuelTankL`; refuel on the bucket is refused; the loader tank is the only diesel draw.
  - Negative: bind the loader and work 20 h; the loader tank drops, the bucket has no tank and no engine hours, and only the loader can become `DUE_SERVICE`.

### F-09-A03 - High - A loader attachment can be bound as the construct power unit, and a machine can be its own attachment

- File/symbol: `src/farmbench/tools/registry/machinery-configure.ts#resolveFleetBinding` lines 46-141 and `configureMachineToolEntry` lines 250-379; `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` lines 433-441, 1043-1059; `src/farmbench/engine/machinery.ts#checkMachineConfigure` lines 913-939.
- Caller chain: `start_work_order machineId=<bucket>` -> `bindRunnableCropWorkOrder`/activation -> `machineCapabilityVerdict`: `boundEquip` is the bucket (`kind: loader`, `capabilities: [construct]`), so the final per-machine gate passes and no loader is required. `configure_machine machineId=<loader> attachmentId=<loader machineId>` -> `resolveFleetBinding` finds the loader -> `checkMachineConfigure` accepts -> stamp.
- Before/after: before, loader attachment work should require the loader (and the loader should never be its own attachment). After, the bucket alone works construct, and the self-attachment stamp raises `ratedLoadT` from the bucket's 0.8 to the loader's 1.5 and marks every sub-task suitable.
- Ledger/NAV effect: the 3,000,000c loader need not be bought to run construct; the rating upgrade changes no cash but changes what the gate will allow.
- Severity: High.
- Exact fix: in `configureMachineToolEntry`, refuse `attachmentId` that resolves to `machine.machineId`; require the attachment's catalog `mount`/`kind` to be compatible with the power unit (a loader attachment only on `skid_loader`). In `machineCapabilityVerdict`, require that a loader attachment be bound to a `skid_loader` power unit and that its fleet record still exists.
- Regressions:
  - Positive: bind `skid_loader` + bucket -> construct allowed at 0.8 t.
  - Negative: `configure_machine attachmentId=<same loader>` -> `IMPLEMENT_INCOMPATIBLE`.
  - Negative: `start_work_order machineId=<bucket>` with no loader -> `IMPLEMENT_INCOMPATIBLE` naming the required power unit.

### F-09-A04 - High - Construct is a repeatable near-free condition pump

- File/symbol: `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction` lines 1540-1661, `#applyInfrastructureConstruction` lines 1066-1152, `#CONSTRUCT_CONDITION_GAIN_PCT` line 111; `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` lines 864-894 (fixed gain, caller `acres`); `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder` lines 1165-1182.
- Caller chain: `start_work_order construct structureId` (acres defaults to field acres, caller may pass any positive acres) -> activate -> dispatch -> completion -> `applyStructureConstruction` grants +10 on the stable basis and stamps only `lastConstructWorkOrderId`. A new order id repeats it until condition 100.
- Before/after: before, a 70-condition machine shed has resale 2,000,000c. After one order, ~2,285,714c resale (+285,714c), for roughly 14,500c of fuel/wear on 40 acres or ~6,200c with `acres: 0.01`. Three orders reach 100 (+857,143c) for under 50,000c. `repair_structure` charges 28,571c per point; construct costs roughly 600-1,450c per point.
- Ledger/NAV effect: fuel/repairs debit only; the NAV uplift is booked by the condition/resale write, not by cash. Repeatable across every structure and the capped infrastructure inventory (max 100).
- Severity: High.
- Exact fix: cap construct gain per asset per crop year (the structure already persists `constructYearIndex`; refuse or zero a second order in the same year), and/or price the construct gain at the repair basis share; also require `acres` to cover a documented minimum area for the target asset and derive the gain from acres actually worked rather than a flat 10. Apply the same annual cap to `applyInfrastructureConstruction`.
- Regressions:
  - Positive: first construct order in the year 70 -> 80 with the published 10-point notice.
  - Negative: second construct order on the same structure in the same year -> 0 gain (`NO_CONSTRUCT_REMAINING`-style refusal) until the next crop year.
  - Negative: a 0.01-acre order -> refused for insufficient area, not a full gain.

### F-09-A05 - Medium - A configured attachment's stamp survives its sale; dispatch keeps the capability

- File/symbol: `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (`sell_machine` lines 1460-1605); `src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries`; `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` lines 374-381, 611-618.
- Caller chain: `configure_machine` stamps `loader.attachmentId = skid_loader_bucket` -> `sell_machine machineId=<bucket>` removes the bucket record -> next construct order resolves `attachmentId` from the loader stamp, finds the catalog row, and gets `attachmentMachine === undefined`, so no laid-up/grounded/service check runs.
- Before/after: the agent owns no bucket but the loader still carries the bucket's catalog capability and rating. No notice or alert.
- Ledger/NAV effect: sale proceeds for the bucket plus retained capability; no write-off of the loader's configuration.
- Severity: Medium.
- Exact fix: in `sellMachine` (and auction settlement) clear `attachmentId`/`configure.attachmentId`/`headerId` from every machine that references the sold machine; in `machineCapabilityVerdict`, resolve the attachment fleet record and refuse `IMPLEMENT_INCOMPATIBLE` when the catalog attachment has no owned fleet record.
- Regressions:
  - Positive: sell the configured bucket -> the loader's stamp is cleared and the next construct order requires a new attachment.
  - Negative: a bucket still owned -> the order proceeds.

### F-09-A06 - Medium - Catalog `suitableConstructTasks` is parsed but never read

- File/symbol: `src/farmbench/catalog/equipment.ts#MachineSchema` lines 123-136 (`ratedLoadT`, `suitableConstructTasks`); `src/farmbench/engine/application-constraints.ts#ATTACHMENT_CONSTRUCT_SUITABILITY` lines 1972-1979, `#constructAttachmentGate` line 2008.
- Caller chain: `configure_machine` -> `checkMachineConfigure` -> `constructAttachmentGate` reads the hardcoded table, not the catalog row the handler already has.
- Before/after: editing `equipment.json` to add `grade` to forks changes nothing; the table still refuses. Today the table and the catalog agree for the four ids, so the divergence is latent.
- Ledger/NAV effect: none directly; a catalog edit silently fails to change the verdict.
- Severity: Medium.
- Exact fix: pass the catalog attachment row's `suitableConstructTasks` into `constructAttachmentGate` (context catalog is already available in `configure_machine`), keeping the table only as a no-catalog fallback; or delete the catalog field and document the engine table.
- Regressions:
  - Positive: blade + `grade` -> allowed.
  - Negative: forks + `grade` -> `WRONG_ATTACHMENT`.
  - Negative: a catalog edit adding `grade` to forks changes the verdict only after the fix (catalog is authority).

### F-09-A07 - Medium - Construct has no quality or defect outcome, and loader passes do not compact soil or damage crops

- File/symbol: `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction`, `#applyInfrastructureConstruction`; `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` lines 1604-1614; `src/farmbench/engine/crop-completion.ts#compactionAfterPass` caller line 1202; `src/farmbench/engine/soil-grading.ts#compactionUplift`.
- Caller chain: construct completion -> fixed +10; no operator skill, weather, overload or misuse input. `compactionUplift` is consumed only at planting, never on a construct pass.
- Before/after: a low-skill, mud-working, overloaded construct pass produces exactly the same condition gain and no field compaction; a ditch "bad grade" is not representable. After (intended), quality should vary and a defect should persist and derate drainage.
- Ledger/NAV effect: no defect write-down, no compaction-driven yield loss.
- Severity: Medium.
- Exact fix: add a construct quality factor (operator skill, machine condition, weather/mud, overload/misuse) that scales the gain and can persist a `constructDefectPct`; feed it into `infrastructureServiceFactor`/drainage; call `compactionAfterPass` on construct passes with the bound implement's stamped weight.
- Regressions:
  - Positive: high-skill, dry, correct-attachment pass -> full 10 points.
  - Negative: low-skill, saturated-ground, overloaded pass -> reduced gain + persisted defect + compaction uplift, observable in `get_structure_status`/`get_soil_report`.

### F-09-A08 - Medium - Loader tip/rollover injury has no caller or consumer

- File/symbol: `src/farmbench/engine/application-constraints.ts#loaderHazardFires` line 2080; `src/farmbench/engine/labor.ts#LOADER_INCIDENT_FATIGUE_GAIN` line 676, `#LOADER_INCIDENT_INJURY_DAYS` line 678, `#loaderReturnToService` lines 764-773.
- Caller chain: none. `machineCapabilityVerdict` computes `tipHazardPct` as response data only in the unreachable loader branch; no Night or activation path rolls `loaderHazardFires`, and the injury constants are imported nowhere.
- Before/after: an overloaded/unsafe loader job cannot injure the operator; after (intended), a seeded roll should open an incident, apply injury days and fatigue, and be recoverable by training/repair.
- Ledger/NAV effect: no workers-comp claim, wage replacement or liability.
- Severity: Medium.
- Exact fix: roll `loaderHazardFires(tipHazardPct, seededDraw)` on loader order activation/progress; on fire, apply `LOADER_INCIDENT_INJURY_DAYS` and `LOADER_INCIDENT_FATIGUE_GAIN` to the operator, open an incident, post the comp claim, and use `loaderReturnToService` as the recovery predicate.
- Regressions:
  - Positive: trained operator + good condition + correct attachment -> no injury roll uplift beyond base.
  - Negative: overloaded, untrained, low-condition job with a firing draw -> injury persisted, availability lost, comp posted once.

### F-09-A09 - Medium - The machine spill seam has no trigger

- File/symbol: `src/farmbench/engine/machinery.ts#recordMachineSpill` lines 2346-2374 (no caller), `#containMachineSpill`, `#cleanMachineSpill`; `src/farmbench/engine/machinery-system.ts#settleMachineSpills` lines 2005-2133.
- Caller chain: nothing calls `recordMachineSpill`, so `machine.spill` is never created; `settleMachineSpills` runs but finds no spill; `MACHINE_SPILL`/`MACHINE_SPILL_UNREPORTED` notices, cleanup once key and `createDairyProductSpill` attribution are all dead for loaders.
- Before/after: hydraulic/fuel release on breakdown leaves no persisted spill; after (intended), a release would persist, spread to the field, and be containable/cleanable at cost.
- Ledger/NAV effect: no cleanup cost, no violation, no soil/water exposure.
- Severity: Medium.
- Exact fix: call `recordMachineSpill(machine, 'hydraulic'|'fuel', litres, tick)` from the breakdown/fire/leak path (or add an explicit operator spill action), and expose contain/clean tools that route through the existing once-keyed settlement.
- Regressions:
  - Positive: a hydraulic failure records a bounded spill; Night posts the cleanup once and clears it.
  - Negative: a second failure while one spill is open is refused (one active spill per machine), not stacked.

### F-09-A10 - Medium - Automatic winter lay-up ignores `layUpRequested` and charges 8,500c per machine

- File/symbol: `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` line 2442-2565 (`const automatic = true`), `#MACHINE_LAY_UP_COST_CENTS` line 2356; `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` lines 1517-1745.
- Caller chain: Night pass at freezing season lays up every machine with a covered shed slot and posts 8,500c each, regardless of `lay_up_machine` having been called; the tool's `layUpRequested` flag is cleared and never read because `automatic` is hardcoded true.
- Before/after: with the loader family (4 machines) plus opening fleet, up to shed capacity (3,000 sq ft / 200 = 15) can be charged 8,500c each (127,500c) without an explicit request. Attachments are laid up separately and then refused for binding until unlaid.
- Ledger/NAV effect: unrequested repairs/cash debits, with no cash gate in the Night path (unlike the tool's `INSUFFICIENT_FUNDS` refusal), so the post can drive cash negative; laid-up machines stop contributing capacity.
- Severity: Medium.
- Exact fix: remove the hardcoded `automatic = true` and honour `layUpRequested` (or delete the tool flag and document automatic lay-up); do not lay up an attachment independently of its loader; require cash or skip when cash is short.
- Regressions:
  - Positive: no `lay_up_machine` call -> no 8,500c charge at freeze.
  - Negative: explicit `lay_up_machine` -> one charge, protection active, `unlay_machine` charges once to return.

### F-09-A11 - Medium - Storm damage is not idempotent per event for structures and machines

- File/symbol: `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage` lines 1338-1365 (structures: no `lastStormDamageEventId`), `#applyMachineStormDamage` lines 1477-1534 (no event stamp); contrast the asset branch lines 1366-1412 and flood stamps.
- Caller chain: `events.ts` lines 1180-1202 applies storm damage per triggered event. Re-applying the same event id (replay, duplicate event record) damages again.
- Before/after: infrastructure assets skip a repeated event id; structures and machines lose condition and resale a second time.
- Ledger/NAV effect: double NAV write-down through `withRecomputedResale`/`applyStructureConditionWrite`.
- Severity: Medium.
- Exact fix: stamp `lastStormDamageEventId` on structures and machines and skip when equal, mirroring the asset and flood paths.
- Regressions:
  - Positive: apply event `hail` once -> one write-down; apply again with the same id -> no change.
  - Negative: a different event id -> a second, legitimate write-down.

### F-09-A12 - Low - Configured tyre pressure has no loader wear/fuel consumer

- File/symbol: `src/farmbench/tools/registry/machinery-configure.ts` lines 530-546, 682-683 (stamps `configure.tyrePressureKpa`); `src/farmbench/engine/crop-operations.ts` lines 423-426 (only planting compaction reads it); `src/farmbench/engine/soil-grading.ts#compactionUplift`.
- Caller chain: `configure_machine tyrePressureKpa` -> stamp -> only `machinePhysicsForOrder` at planting. Loader wear/fuel (`applyMachineWear`, `regimeFuelUplift`) never reads it.
- Before/after: lowering loader tyre pressure changes no wear or fuel; `calibrate_equipment kind: tyres` does affect fuel through `regimeFuelUplift` (`tyresOverdue`), so the calibration seam is live while the pressure stamp is cosmetic for loaders.
- Ledger/NAV effect: none.
- Severity: Low.
- Exact fix: either read `configure.tyrePressureKpa` into loader wear/fuel (or into `compactionUplift` for construct passes), or refuse `tyrePressureKpa` on non-planting machines and document the planting-only scope.
- Regressions:
  - Positive: low tyre pressure on a loader construct pass -> lower compaction/wear.
  - Negative: the same stamp on a planter still changes planting compaction (unchanged).

### F-09-A13 - Low - Construct and weather clearing match asset ids by substring

- File/symbol: `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction` lines 1611-1628 (`asset.id.includes(input.structureId)`), `#applyStructureWeatherDamage` lines 1341-1345, `#applyFloodAssetExposure` lines 1815-1818.
- Caller chain: structure construct/storm/flood passes map over all infrastructure assets and select by substring or field-id substring.
- Before/after: a construct on structure `barn` can clear failure and raise condition on `barn_north`; a storm targeting field `F-1` can attribute damage to a structure whose id contains `F-1`.
- Ledger/NAV effect: cross-asset condition/NAV writes without a matching repair charge.
- Severity: Low.
- Exact fix: match by exact id or the explicit `structure.infrastructureAssetId` link, never `includes`.
- Regressions:
  - Positive: construct on `barn` touches only the linked `barn_asset`.
  - Negative: a sibling `barn_north` asset keeps its failed flag and condition.

### F-09-A14 - Low - All four loader-family rows are classified yard-only and add no machine slot

- File/symbol: `src/farmbench/engine/scheduler/capacity.ts#isYardOnlyMachine` lines 313-325, `#capacityResourcesForState` lines 372-394.
- Caller chain: `createSchedulerSystem`/`capacityResourcesForState` -> `isYardOnlyMachine` returns true for any catalog row whose capabilities are exactly `['construct']`; all four loader-family rows qualify, so buying a loader or attachment adds zero field-machine slots.
- Before/after: on the opening farm the ten other machines keep slots positive, so the loader dispatches. If the loader family were the only fleet, `machines` would be 0 and a bound construct order could not dispatch. The classification also hides the loader's real field capacity from `get_action_capacity`.
- Ledger/NAV effect: none directly; it distorts capacity accounting and can strand an order in a loader-only fleet.
- Severity: Low.
- Exact fix: classify yard-only by an explicit catalog property (or `mount`/kind list such as the TMR wagon), not by "single capability is construct".
- Regressions:
  - Positive: a farm with only the loader reports one machine slot and dispatches one construct order.
  - Negative: a true yard implement (TMR wagon) still adds no field slot.

## Non-finding disclosures

- Loader family is not in `starting_fleet`; construct requires acquisition (3,000,000c + attachment). This is a scope fact, not a defect.
- Loader `mount: self_propelled` and `kind: loader` are catalog choices that make attachments look like power units; the fix belongs in the gates above, not in a catalog rename.
- Machinery NAV uses recorded resale while the sale quote re-derives with as-of age; for the loader (no acquisition date stamped) both use the hours proxy, so no loader-specific split was found.
