# Stage 3 — Scheduling

> **Audit snapshot (2026-12-29).** This document preserves the original audit evidence.
> Remediation status for IRR-01..IRR-11 is in [findings-and-fixes.md](findings-and-fixes.md)
> (§ Implementation status) and [verification.md](verification.md).

**Scope:** `irrigate_field` (`M/A/E`) for bounded millimetres and machine/operator binding;
`schedule_irrigation` (`M/A/E`) for noisy sensor advice; `inspect_pivot` (`*`) for
uniformity/service.

**Frame:** seed not executed (static audit; no dispatcher probe); ruleset `realism_v1`;
difficulty `standard`; opening = default `buildStartingState` (40-ac `home_place_40` lease,
field `F-001` with two opening strip zones + `gridRef`); horizon 365 days.

## Evidence matrix

| Capability | Public tool/action & schema | Registration & availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state + invariants | Observation / alert | Ledger / NAV | Exact symbols | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Order an irrigation pass | `irrigate_field`; `schemaWithExtraArgs` + zone scope (`zoneId`, `zones[]`); required alternatives `[field_id, fieldId]`, `[mm, depthMm, depth_mm]` | `fieldWorkToolEntries` order 15.1, domain `field_work`, phase `M/A/E` | `assertIrrigationOrderGates(createIrrigateWorkOrder(...))` | `createIrrigateWorkOrder` (`mm ∈ (0, 100]`, `acresForZoneCreate`), `assertIrrigationOrderGates` (`failedInfrastructureKinds`, `checkIrrigationFeasibility`, `fieldWaterSetbackCheck`, violation escalation), `maybeActivateCropWorkOrder(requireRunnable → bindRunnableCropWorkOrder)` | `runScheduler` in `createSchedulerSystem` advances the order; on completion the completed clock drives `applyCropWorkOrderCompletion` | `state.workOrders[]` gets an `irrigate_run` order with `effectData.kind === 'irrigate_field'`; `checkIrrigationFeasibility` may lazily create `WR-`/`WELL-` and returns `feasibility.water` which the gate commits; order activation persists machine/operator binding | rejection codes: `NO_WATER_RIGHT`, `WATER_RIGHT_EXCEEDED`, `WELL_CAPACITY_EXCEEDED`, `WATER_RIGHT_ACREAGE_EXCEEDED`, `SOIL_SATURATED`, `BELOW_WILTING_POINT`, `PIPE_BURST_ACTIVE`, `IRRIGATION_ASSET_FAILED`; warnings for setback breach / unknown distances | none at order time; on completion `applyIrrigateCompletion` debits `utilities`/cash | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (15.1); `src/farmbench/tools/registry-work-orders.ts#createIrrigateWorkOrder`, `#maybeActivateCropWorkOrder`; `src/farmbench/tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates`; `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility`, `#applyIrrigateCompletion` | source-verified |
| Sensor-advised pass | `schedule_irrigation`; generated fallback keys `action, fieldId, field_id, mm` | `cropAnimalExpansionToolEntries` order 146.5, phase `M/A/E` | inline `invoke` → `sensorIrrigationAdvice` → `assertIrrigationOrderGates(createIrrigateWorkOrder(...))` | advice uses seeded noise `uniform(seed, 'sensors', ...)`; `advisedMm ∈ (0, 50]`; the submitted order is gated identically to `irrigate_field` | same scheduler order/completion | same `workOrders[]`; `FIELD_IS_ENERGY_SITE` refusal for energy sites; `NO_IRRIGATION_NEEDED` when advice is 0 | returns `advice` (`advisedMm`, `uncertainty/confidence`, `observedMoistureMm`), `orderId`; exact hidden `field.soil.waterMm` is not published | none until completion | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` (146.5); `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice` | source-verified |
| Inspect / service pivot | `inspect_pivot`; schema `fieldId/field_id`, `uniformityPct/uniformity_pct` (0-100), `service` | `fieldWorkToolEntries` order 15.16, phase `*` | inline `invoke` → `walkPivotInspection` / `servicePivot` | with `service: true` calls `servicePivot` (charges 6,000 c, uniformity +8 or 95 floor, max 100) | none | writes `field.pivotUniformityPct`; `servicePivot` refuses dryland (`NO_IRRIGATION_SYSTEM`), `ALREADY_CONTAINED` at 100 | returns `uniformityPct`, `clogged`, `underWateredShare`, `recommendation`, `serviced`, `costCents` | `servicePivot` debits `repairs`, credits `cash` | `src/farmbench/tools/registry/field-work.ts` (15.16); `src/farmbench/engine/water-operations.ts#servicePivot`; `src/farmbench/engine/water-rights.ts#walkPivotInspection`, `#pivotUniformityFactor` | source-verified |
| Zoned-field completion (default opening) | any of the above on a zoned field (the opening always has two zones) | reached from `createSchedulerSystem` advance | `applyZoneDECommit` case `'irrigate_run'` | adds `effectData.mm` to `field.zoneSoils[zoneId].waterMm` and `saturation` | `scheduler/index.ts` marks `deGated = isZoneDEOp('irrigate_run')`, fans out zones when `order.zones === undefined`, and **skips** `applyCropWorkOrderCompletion` (`!(deGated && deZoned)`) | writes `zoneSoils`; does **not** touch `water.rights[].usedMl`, `water.irrigationEvents`, `field.soil.waterMm` | no notice, no alert, no `IRR-` event | **no ledger posting** | `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` (`case 'irrigate_run'`), `#ZONE_DE_OPS`; `src/farmbench/engine/scheduler/index.ts` (deGated/deZoned skip + fan-out) | source-verified |

## Trace

1. **Exposed.** `irrigate_field` has exactly one entry (order 15.1) with a hand-written schema
   plus zone-scope properties; `schedule_irrigation` (146.5) and `inspect_pivot` (15.16) each have
   one entry. Phases `M/A/E` for the two mutations and `*` for the read. The provider-visible
   schema for `irrigate_field` admits `mm`, `depthMm`, `depth_mm`, `zoneId`, `zones`, and the
   boundary requires a field id and a depth.
2. **Reachable.** No `available` predicate or domain gate. The order needs a machine/operator
   binding; without an explicit `machine_id`/`operator`, `maybeActivateCropWorkOrder` calls
   `bindRunnableCropWorkOrder`, which binds a free machine and operator automatically, or queues
   the order when the fleet/crew is full (no charged `proposed` no-op).
3. **Executed.** `assertIrrigationOrderGates` re-checks feasibility after the order is built:
   failed well/pump infrastructure (`IRRIGATION_ASSET_FAILED`), permit/well/soil gates
   (`checkIrrigationFeasibility`), and setback breach escalation. On refusal it returns the
   original `state`, so no order or lazy right is committed. On success it commits
   `feasibility.water` (the lazily created right/well for parcels that support irrigation).
4. **Effective — un-zoned path.** `applyIrrigateCompletion` clamps the applied depth to
   `min(effectData.mm, remainingRightMm, remainingCapacityMm)`, discloses a capacity clamp
   (`IRRIGATION_CAPACITY_CLAMPED`), refuses a burst pipe (`PIPE_BURST_ACTIVE`), derives stage
   weight from the persisted stand stage, pivot uniformity from the persisted field, computes
   `volumeMl`, `energyKwh` and `costCents` from the persisted well and right tariff, charges
   `usedMl`, appends an `IRR-` event, and writes the soil-water increment clamped to field
   capacity (with a `IRRIGATION_OVERAPPLICATION` notice when water cannot be retained). Retry
   safety is supplied by the scheduler: only orders in `progressed` (newly completed this tick)
   are settled, so an already-complete order is not re-settled.
5. **Effective — zoned path (FAILS).** The standard opening field `F-001` is created with
   `buildOpeningStripZonesForField` (`attachRealismZonesToField` → `field.zones.length === 2`,
   `zonesEnabled` default). `createIrrigateWorkOrder` leaves `order.zones` undefined for a
   whole-field call and sets it for a zone call; either way `isZoneDEOp('irrigate_run')` is true.
   The scheduler's completion block skips `applyCropWorkOrderCompletion` (`!(deGated && deZoned)`)
   and calls `applyZoneDECommit` per zone, whose `'irrigate_run'` branch only adds `mm` to
   `zoneSoils[zoneId].waterMm`. Consequences (all source-verified):
   - `water.rights[].usedMl` never increases, so `remainingMlForRight` never falls; the
     annual cap never binds and `get_water_status` keeps reporting the full remaining volume.
   - `water.irrigationEvents` is never appended, so `pumpedTodayLitres` stays 0 and the daily
     well-capacity cap never reduces (`applyIrrigateCompletion` also skips this path entirely).
   - No `utilities` ledger debit: energy is never charged.
   - No stage weight, pivot uniformity, setback efficacy, VRI factor or burst-pipe check at
     settlement.
   - `field.soil.waterMm` is unchanged; the ET-deficit path in agronomy reads
     `field.soil.waterMm` (and the zoned quality path reads `zoneSoil` only for nitrogen), so the
     zoned water is agronomically inert (**IRR-07**).
   This turns paid water into unlimited free water and removes the entire economic edge of the
   persona on the default opening. **IRR-01**, Critical.
6. **Settled and durable — un-zoned path.** One `utilities`/`cash` posting per completed order,
   one `IRR-<orderId>` event, right usage reconciled against the annual limit by `assertWater`.
7. **Repeatable.** The order-id-keyed event and updated `usedMl` mean a second pass draws down
   the remaining annual allocation; the un-zoned path re-checks the capacity each day. On the
   zoned path none of this happens, so repeatability is meaningless until IRR-01 is fixed.

**Other defects visible at this stage**

- **IRR-06**: `inspect_pivot` with a caller-supplied `uniformityPct` writes that value straight to
  `field.pivotUniformityPct` (no engine authority), and nothing in the engine ever lowers
  uniformity — so the clogged-pivot pipeline and the priced `servicePivot` recovery can only be
  entered by the caller volunteering a bad number.
- **IRR-08**: the generated provider schema for `schedule_irrigation` declares `mm`, but the
  handler computes `advice.advisedMm` and never reads `input.mm`.

**Stage verdict:** order creation and the un-zoned settlement path are complete; the default
zoned opening runs an inert, uncharged settlement path (**IRR-01**). Evidence class:
`source-verified`; no runtime probe.
