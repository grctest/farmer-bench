# Findings and fixes

Re-derived on 2026-12-28 from the current tree for `prompts/consequences/equipment/14-infrastructure-and-automation.md`.

Evidence class for every finding below is **source-verified** unless marked otherwise. No runtime probe was authorized or run; severity is based on source reading, not on measured NAV impact.

## Resolved since prior audit

The prior report in this folder was a static-reference stub. It recorded no behavioural findings (it only asserted that 23 source anchors resolved with 0 missing). Re-checked in this pass: every anchor named by the prompt still resolves in the current tree. There is no prior behavioural finding to close.

| Prior claim | Status | Current evidence |
|---|---|---|
| 23/23 prompt anchors resolve, 0 missing | Still open (re-verified) | Symbols re-read in `infrastructure-assets.ts`, `infrastructure-service.ts`, `automation-profiles.ts`, `automation-assets.ts`, `automation.ts`, `automation-effects.ts`, `info-sensors.ts`, `sensor-irrigation.ts`, `power-system.ts`, `diversified-enterprises.ts`, `predation.ts`, `water-operations.ts`, `greenhouse-climate.ts`, registry files and scoring. |
| No behaviour verified | Still open | Corrected by this report: behavioural chains are now traced from source. |

---

## Critical

None found. The core paths (infrastructure failure service derates, Night failure rolls, field-work blocking, pump/well irrigation gating, automation power/condition gating, sensor drift into irrigation advice, generator fuel/outage accounting, energy-settlement once keys) are all present in current source.

## High

### F1 — Failed fence/gate assets do not reach livestock escape or predation

- **File / symbol**: `src/farmbench/engine/predation.ts#predationRisk`, `#checkBarnHygiene`, `#advancePredationNight`; `src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS`, `#advanceInfrastructureNight`; `src/farmbench/engine/farm-security.ts#theftExposureFactor`; `src/farmbench/engine/scenario.ts#STRUCTURES` (`perimeter_fence`).
- **Caller chain**: `manage_predation` → `predationRisk(state, herd, clock, state)` (also `advancePredationNight`); `get_observation` → `predationAlerts`. `predationRisk` reduces only on `herd.predation.controls` (excluding `guardian_dog`), `assignedGuardianReduction`, disposal method, uncollected carcasses and bedding; it never reads `extendedSystems.infrastructure.assets`.
- **Before / after state**: `advanceInfrastructureNight` can set `asset.failed = true` (`failedYearIndex`, `failedDay`) and drop `conditionPct` by 15 for a `fence`/`gate`. The herd's persisted predation record and the nightly kill probability are unchanged. The only downstream read is `theftExposureFactor`/`theftUpliftForKind` in `farm-security.ts`, which raises theft loss.
- **Ledger / NAV**: failed fence/gate writes down `infrastructureAssetNavValueCents` only. No livestock loss, no escape liability, no compliance record.
- **Evidence class**: source-verified.
- **Severity**: High — the prompt's required proof that `predationRisk` and `checkBarnHygiene` consume failure state rather than caller flags is not met, and `perimeter_fence` (a `StructureState`, condition 60 at opening) is not linked to the `fence`/`gate` asset or to predation.
- **Exact fix**: add a state-derived perimeter factor in `predationRisk`: read `state.extendedSystems.infrastructure.assets` for failed `fence`/`gate` scoped to the herd's field (or unscoped), read the related `perimeter_fence` structure condition, and multiply `probability` by a capped multiplier; persist an `escape` predation event kind in `advancePredationNight` when a failed enclosure roll fires. Feed the same factor to `checkBarnHygiene` (unresolved access) and to `predationAlerts` (breach alert naming `repair_infrastructure_asset`).
- **Positive regression**: seed 1, a `fence` asset failed by `inspect_infrastructure_asset`/Night, herd with `predation` seam → next `advancePredationNight` raises `predationRisk` and can record an escape/kill event; NAV, herd head count and compliance change accordingly.
- **Negative regression**: no failed `fence`/`gate` assets → `predationRisk` probability is identical to the current function (bit-identical when no assets).

### F2 — On-farm energy shortfall does not feed power availability or stop automation

- **File / symbol**: `src/farmbench/engine/diversified-enterprises.ts#ENERGY_TECHNOLOGIES`, `#convertFieldToEnergy`, `#settleEnergyContracts`, `#energyShortfallLoadSheddingNote`; `src/farmbench/engine/power-system.ts#powerAvailable`, `#derivePowerAvailabilityFactor`.
- **Caller chain**: `convert_field_to_energy` → `convertFieldToEnergy` writes `field.energyUse`, a `StructureState` and `extendedSystems.diversified.energySites`. It never writes `extendedSystems.power`. `powerAvailable` and `derivePowerAvailabilityFactor` read only `state.extendedSystems.power` (gridUp, generatorKw/fuel, autoTransfer) and the automation load from `installedAutomationLoadKw`. `energyShortfallLoadSheddingNote` is documentation only and returns `shedding.mode`.
- **Before / after state**: a low solar/wind year settles at `ENERGY_CONTRACTED_FLOOR_SHARE = 0.4` in `settleEnergyContracts`, but no power state, automation execution, or outage record changes.
- **Ledger / NAV**: revenue is posted (cash/other_income) with `energySettlementOnceKey`; no automation loss, no outage, no power shortfall cost.
- **Evidence class**: source-verified.
- **Severity**: High — the prompt's delayed-degradation claim "an energy shortfall stops automation" is **refuted**; `POWER_LOAD_SHEDDING_MODE = 'skip_all'` only describes grid-outage behaviour, and energy sites are economic contracts, not generation feeding `powerAvailable`.
- **Exact fix**: either (a) wire a documented energy-generation contribution into `powerAvailable`/`derivePowerAvailabilityFactor` (bounded to installed site capacity × `conditionFactor`) so a shortfall can derate automation, or (b) explicitly reclassify energy sites as contract-only in the prompt-facing capability documentation and remove the "shortfall stops automation" claim from the consequence contract. If (a), add a persisted shortfall/outage record and a conversion of site condition into the power seam.
- **Positive regression**: with a solar/wind site and grid down, the site's metered or contracted output reduces the automation load deficit, and a weak-resource year records a power shortfall that blocks a Night automation.
- **Negative regression**: no energy sites → `powerAvailable` and automation execution unchanged.

## Medium

### F3 — Runoff stamps persist after repair and have no recovery/contain action; blocked outlet never stamps

- **File / symbol**: `src/farmbench/engine/infrastructure-assets.ts#stampDrainageRunoff`, `#drainageRunoffStampsFor`, `#floodRunoffExposureBonusPct`, `#repairInfrastructureAsset`; `src/farmbench/engine/water-operations.ts#setDrainageBlocked`.
- **Caller chain**: `advanceInfrastructureNight` → `applyStorageNightTail` → `stampDrainageRunoff` for fields whose drainage asset newly fails. `drainageRunoffStampsFor` is read only by `floodRunoffExposureBonusPct` inside `applyFloodAssetExposure`. `repairInfrastructureAsset` does not clear stamps; `drainageRunoffStampsFor` has no consuming disposal/contain action. `manage_water_ops action:block` → `setDrainageBlocked` sets `outletBlocked` only (affects `effectiveDrainageCoefficientMmPerDay` and `stormTileBlowoutProbability`), with no runoff stamp and no `waterOpsAlerts` entry.
- **Before / after state**: runoff stamps (`fieldId`, `yearIndex`, `day`, `waterMm`, `soilLossKgHa`, `source`, `spreadToFieldIds`) are FIFO-capped at 60 and survive repair and year rollover. A blocked outlet immediately lowers the drainage coefficient and raises blowout probability but creates no persisted contamination/runoff record.
- **Ledger / NAV**: repair cost posted; flood exposure bonus is up to +10% condition loss on exposed assets on that field (flood events only). No separate contamination liability.
- **Evidence class**: source-verified.
- **Severity**: Medium — recovery does not clear the persisted runoff history (only FIFO eviction), and the "block a culvert before a storm" path has no direct off-field spread stamp.
- **Exact fix**: add a priced containment/cleanup action to clear or decay stamps (e.g. `manage_water_ops action:clear_runoff` posting a containment cost and removing stamps for the field), and stamp a `DrainageRunoffStamp` when an outlet is blocked across a storm night (in `advanceDrainageNight` or `advanceInfrastructureNight`), with notice and enabling tool.
- **Positive regression**: blocked culvert + heavy rain → stamped runoff with `spreadToFieldIds` and higher flood exposure on the field; clearing the containment removes the stamp for a real cost.
- **Negative regression**: no failed drainage asset and no blocked outlet → no stamps, zero flood bonus (unchanged).

### F4 — Disposing an infrastructure asset leaves field service derates stale

- **File / symbol**: `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries` (`dispose_infrastructure_asset` handler); `src/farmbench/engine/infrastructure-service.ts#applyInfrastructureServiceDerates`.
- **Caller chain**: `dispose_infrastructure_asset` filters `assets` directly and returns the new state; it does not call `applyInfrastructureServiceDerates`. Other inventory mutations (`addInfrastructureAsset`, `repairInfrastructureAsset`, `inspectInfrastructureAsset`, `applyStructureWeatherDamage`, `applyFloodAssetExposure`) do.
- **Before / after state**: after disposing a failed `ditch`/`culvert`/`lane`/`field_entrance` (or pump/well), `field.infrastructureServiceFactor` and `field.drainage.assetServiceFactor` retain the previous derated value until another inventory mutation happens. `infrastructureBlocksField` reads the asset list (so the block itself clears), but tile drainage and general field service stay derated.
- **Ledger / NAV**: no cash; the asset drops out of `infrastructureAssetNavValueCents`. Existing field derate remains, potentially lowering crop settlement with no owning asset.
- **Evidence class**: source-verified.
- **Severity**: Medium — stale paired reference; the prompt explicitly asks for no stale paired references after sale/disposal.
- **Exact fix**: wrap the `dispose_infrastructure_asset` return in `applyInfrastructureServiceDerates`, mirroring all other inventory mutations.
- **Positive regression**: dispose a failed `culvert` → field `drainage.assetServiceFactor` returns to 1 in the same call and `get_drainage_status` shows `infrastructureServiceFactor: 1`.
- **Negative regression**: with no other asset on the field, factor is already 1 and behavior is unchanged.

### F5 — Drifted sensors keep full NAV residual; no sensor disposal/reassignment

- **File / symbol**: `src/farmbench/engine/scoring.ts#sensorCapitalCents`; `src/farmbench/engine/info-sensors.ts#sensorResidualCents`; `src/farmbench/engine/automation-assets.ts#AUTOMATION_EXCHANGE_CAPABILITIES`.
- **Caller chain**: `computeNav` → `sensorCapitalCents` returns the full catalog `costCents` for active, non-expired sensors (falls back to `sensorResidualCents` only for unknown kinds), ignoring `drift` and `accuracy`. `recalibrateSensor` changes `drift`/`accuracy`; NAV before and after is unchanged. `AUTOMATION_EXCHANGE_CAPABILITIES.sensorResale` and `sensorReassignment` are `false`.
- **Before / after state**: a drifted sensor (`drift` up to 1) carries the same NAV as a fresh one until catalog expiry; recalibration costs 3,500 cents with no NAV change; there is no resale path.
- **Ledger / NAV**: `recalibrate_sensor` posts `repairs`/`cash` 3,500; sensor NAV is unaffected by drift.
- **Evidence class**: source-verified.
- **Severity**: Medium — valuation does not consume the sensor's real condition; a drifted sensor is not discounted and cannot be disposed.
- **Exact fix**: price `sensorCapitalCents` as `costCents * (1 - drift*bounded)` or `costCents * accuracy`, and expose an explicit disposal path (or document that sensor residual is zero on expiry only). If disposal is added, mirror the automation sale gate with no caller price.
- **Positive regression**: after `advanceSensorDriftNight` raises drift, `computeNav`'s sensor bucket falls; `recalibrate_sensor` restores it by the recovered accuracy for 3,500 cents.
- **Negative regression**: fresh sensor → NAV equals current `costCents`.

### F6 — No drainage outlet/blocked-drainage alert; no neighbour/water-body spread

- **File / symbol**: `src/farmbench/engine/water-operations.ts#waterOpsAlerts`; `src/farmbench/engine/infrastructure-assets.ts#OFF_FARM_SPREAD_SCOPE`, `#offFarmSpreadPolicy`.
- **Caller chain**: `buildObservation` → `waterOpsAlerts` emits only unresolved frost arms (`waterops:frost:`) and latest frozen/clear trough checks (`waterops:trough:`). `manage_water_ops action:block` produces no alert; `get_drainage_status` is a manual read. `offFarmSpreadPolicy()` is a documentation hook and `OFF_FARM_SPREAD_SCOPE = 'farm_only'`.
- **Before / after state**: `field.drainage.outletBlocked` persists, and `effectiveDrainageCoefficientMmPerDay` drops; observation's water desk carries the flag but no `AlertObservation` exists.
- **Ledger / NAV**: none directly; drainage coefficient feeds tile drainage, which feeds waterlogging and yield.
- **Evidence class**: source-verified.
- **Severity**: Medium — the "observable and actionable" proof has no alert for a blocked outlet; off-farm spread (neighbours, water bodies) is explicitly scoped out.
- **Exact fix**: add a `waterOpsAlerts` row for `field.drainage.outletBlocked` and for `tileBlowout` with severity, field id, and enabling tool (`manage_water_ops action:unblock` / `repair_tile`), and emit a persisted neighbour/water-compliance notice or document that spread stops at the farm boundary.
- **Positive regression**: block an outlet → next `buildObservation` includes a drainage alert with field id and `manage_water_ops`.
- **Negative regression**: no blocked outlet → no extra alert.

### F7 — Digester revenue has no year-end auto settlement or due notice

- **File / symbol**: `src/farmbench/engine/diversified-enterprises.ts#settleBiogasRevenue`, `#buildDigester`; `src/farmbench/engine/systems.ts#settleEnergyAtYearEndNight`.
- **Caller chain**: `settle_biogas_revenue` tool only; no caller in `systems.ts`, `labor-system.ts` or scheduler. By contrast, `settleEnergyContracts` has the year-end Night pass in `systems.ts`, so solar/wind cash settles without a manual call.
- **Before / after state**: a digester can exist for a full year with `lastSettledYearIndex` unset and never pay revenue unless the agent calls the tool; there is no deadline/scheduled notice.
- **Ledger / NAV**: revenue and digestate inventory/cost are posted only by the tool, with `biogasSettlementOnceKey`.
- **Evidence class**: source-verified.
- **Severity**: Medium — asymmetry with solar/wind; a missed tool call strands the digester's annual contract.
- **Exact fix**: add a year-end pass analogous to `settleEnergyAtYearEndNight` in `systems.ts` invoking `settleBiogasRevenue`, and a scheduled due notice (`enablingTool: 'settle_biogas_revenue'`).
- **Positive regression**: digester present at day 365 Night with herd ≥ `DIGESTER_MIN_HEAD` and power available → revenue posts once and `lastSettledYearIndex` stamps.
- **Negative regression**: no digester → no-op.

### F8 — Energy sites have no scheduled maintenance/cleaning/winterisation

- **File / symbol**: `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy`, `#settleEnergyContracts`; `src/farmbench/engine/infrastructure-service.ts#INSPECTION_DUE_DAY`.
- **Caller chain**: `convert_field_to_energy` creates a structure and `EnergySite`; only storm/flood events (`applyStructureWeatherDamage`/`applyFloodAssetExposure`) reduce condition. `INSPECTION_DUE_DAY` has no solar/wind entry, and there is no tool to service an energy site.
- **Before / after state**: condition starts at 100 and only event damage lowers `energyCapacityFactor`; no annual maintenance debit is booked for solar/wind (unlike automation `chargeAutomationAnnualMaintenance` and tile `advanceDrainageNight`).
- **Ledger / NAV**: condition reduces `kwhGenerated` and the settlement payout; no upkeep charge exists.
- **Evidence class**: source-verified.
- **Severity**: Medium — the prompt's required upkeep ("scheduled maintenance") is not implemented for energy sites.
- **Exact fix**: add a per-site annual maintenance charge and/or a conditional inspection/service tool that restores `structure.condition` for a price, stamping per year.
- **Positive regression**: an energy site at 100% condition pays the annual maintenance once and can be serviced back from storm damage.
- **Negative regression**: no energy sites → no charge.

## Low

### F9 — Construct work order can clear a failed flag without restoring full condition

- **File / symbol**: `src/farmbench/engine/infrastructure-assets.ts#applyInfrastructureConstruction`.
- **Caller chain**: `repair_infrastructure_asset` with a completed `construct` work order bound to the asset → `applyInfrastructureConstruction` adds `CONSTRUCT_CONDITION_GAIN_PCT` (10) capped at 100 and sets `failed` false when `conditionPct > STRUCTURE_FAILED_CONDITION_PCT` (20).
- **Before / after state**: a failed asset at condition 21 (after +10) loses the `failed` flag, so `infrastructureBlocksField` no longer blocks even though condition is 31.
- **Ledger / NAV**: no cash in this handler; the construct work order is priced elsewhere. NAV rises with condition and the failure write-down is removed.
- **Evidence class**: source-verified.
- **Severity**: Low — bounded by once-per-work-order and once-per-year (`constructYearIndex`), and the construct work order has its own cost.
- **Exact fix**: either require `conditionPct >= 100` (or at least above the failure threshold) before clearing `failed`, or document the intended "temporary stabilization" seam.
- **Positive regression**: constructing at condition 15 (→25) still clears failure and restores service at a real work-order cost.
- **Negative regression**: already-construct-year or same work order → `applied: false`.

### F10 — `pumpDependentOrdersGate` is only an exposure-notice path at Night

- **File / symbol**: `src/farmbench/engine/infrastructure-assets.ts#pumpDependentOrdersGate`, `#applyPumpDependentOrderExposure`; `src/farmbench/tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates`.
- **Caller chain**: `pumpDependentOrdersGate` is called only by `applyPumpDependentOrderExposure` inside `advanceInfrastructureNight`. Order creation blocks failed well/pump via a separate `failedInfrastructureKinds` check in `assertIrrigationOrderGates`.
- **Before / after state**: an already-active irrigation order is blocked and noticed at Night; new orders are refused `IRRIGATION_ASSET_FAILED`. No extra state change for the order beyond the notice.
- **Ledger / NAV**: none.
- **Evidence class**: source-verified.
- **Severity**: Low — intended hardening is reached through two symbols, not one; a reader of the prompt could wrongly think the paired gate alone blocks orders.
- **Exact fix**: consolidate `assertIrrigationOrderGates` and `pumpDependentOrdersGate` onto one `pumpDependentOrdersGate` call (or alias) so status, creation and nightly exposure share one authority.
- **Positive regression**: failed pump + new irrigation order → identity `IRRIGATION_ASSET_FAILED` with failed asset ids.
- **Negative regression**: healthy pump/well → order accepted, gate `blocked: false`.

## Summary

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 2 (F1, F2) |
| Medium | 6 (F3–F8) |
| Low | 2 (F9, F10) |
