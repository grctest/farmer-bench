# Findings and fixes — flower-zone specialist farmer

Severity: **Critical** = core-loop blocker, state corruption, harness crash or money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

Every finding carries an exact file/symbol fix and a positive and negative regression scenario. Evidence classes are source-verified unless stated otherwise.

---

## FZ-01 — Zoned flower harvest drops the cooler prerequisite and holding record (High)

**Status:** open. This is the still-open cooler portion of ZO-04 at its current owner. It is a *shared zone path dropping a flower-specific gate*, which the prompt defines as a defect, not proof of a flower loop.

**Source evidence**
- Whole-field path: `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` calls `flowerCoolingGate(state)` at line 1459; when `!ok` it requeues the order with `pausedReason: COOLING_REQUIRED` (1467-1473), emits a notice with the enabling tool (1476-1489), and returns before minting any lot. On success it stamps `holdingTempC`/`holdingRhPct` from the cooler onto the lot's storage quality (1542-1549).
- Zoned path: `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` harvest case (lines 1006-1125) derives `flowerHarvest`/`flowerQuality` (1034-1055) and calls `harvestZone` (1081-1118) but **never calls `flowerCoolingGate`**; a file-wide grep for `cooler|Cooling` in this module finds only an unrelated holding-hours profile at line 600.
- `src/farmbench/engine/crop-zones.ts#harvestZone` builds `flowerStorageQuality` at lines 1339-1349 with `handlingClass`, `storageLossPct` and `flowerQuality` but **no `holdingTempC`, `holdingRhPct`, `holdingMode` or cooler `structureId`**; the minted lot (1394-1431) inherits that snapshot. Cut labour *is* booked per zone through `settleZoneFlowerCutLabour` (crop-zone-commit.ts:698-749, called at 1257), so this finding is limited to the cold-chain/holding seam.
- Sale still enforces a cooler: `src/farmbench/tools/registry/market-channels.ts:799-813` refuses any `isFlowerLot(lot)` sale with `COOLING_REQUIRED` when no serviceable cooler exists.
- Decay consequence: `src/farmbench/engine/flower-quality.ts#advanceFlowerQuality:160-169` treats a lot with no numeric `holdingTemperatureC`/`holdingRhPct` as `no_cooler` and uses `NO_COOLER_TEMPERATURE_C` (24 °C) / `NO_COOLER_RH_PCT` (55 %), so a zoned lot decays faster than an equivalent whole-field lot even after the agent builds a cooler.

**Impact:** an agent can complete zoned cuts with no cooler and no `COOLING_REQUIRED` notice or enabling tool, minting bunches that decay on warm-room constants and cannot be sold until a cooler is built. This is materially misleading (the whole-field advertisement says a cooler is a hard cut prerequisite), economically harmful, and a dropped cold-chain gate. It does not mint money and is not a core-loop blocker because a cooler is still required at sale — hence High, not Critical.

**Exact fix**
1. In `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit`, harvest case, immediately after `flowerHarvest` is resolved (~line 1034-1055) and before `harvestZone` (~line 1081), call `flowerCoolingGate(state)` (from `engine/infrastructure-assets.ts:435`, already imported for other paths in sibling modules; add the import and `COOLING_REQUIRED_CODE`). On `!ok`, return `state` with the order set to `queued`, `machineId`/`operatorId` cleared, `pausedReason: COOLING_REQUIRED_CODE`, `pausedDay`/`pausedYearIndex`, and append a `NOTICE-${COOLING_REQUIRED_CODE}-${order.id}-...` notice carrying `cooling.data.enablingTool` — mirroring `crop-completion.ts:1460-1492`. Do not advance zones, the cut counter or inventory on that branch.
2. On the success path, call `flowerCoolerCapacityGate(state, expectedBunches, cooling.structureId)` (`infrastructure-assets.ts:506`) so a zoned cut is capacity-bounded like `hold_flowers` (`tools/registry/storage.ts:1803`); on `COOLER_FULL` requeue with the published enabling tool.
3. Thread `holdingTempC: cooling.holdingTempC`, `holdingRhPct: cooling.holdingRhPct` and the cooler `structureId` into `harvestZone` by extending `ZoneHarvestInput` (`crop-zones.ts:1086-1121`) and merging them into `flowerStorageQuality` at `crop-zones.ts:1339-1349` (and the lot's `storageStructureId` where the storage-state schema allows it), so `advanceFlowerQuality` sees a linked cooler.

**Positive regression:** with a serviceable flower cooler of sufficient bunch capacity, a zoned `cut_flowers` cut settles; the lot's `storageQuality` carries `handlingClass: 'ornamental'`, the cooler's setpoints and a structure id; a Night `advanceFlowerQuality` pass uses those setpoints, and `sell_direct` through `florist_direct` accepts the lot.

**Negative regression:** with no cooler (or a failed or over-full cooler), booking and completing a zoned flower harvest order leaves zones/stand untouched, mints no lot and does not increment `cutsThisYear`; the order is `queued` with `pausedReason: COOLING_REQUIRED`, and a notice names `build_structure`/`repair_structure`/`sell_product` as the enabling tool.

---

## FZ-02 — `zoneStandPlanterParity` has no live caller (Medium)

**Status:** open. This is the still-open dead-helper portion of ZO-04 at its current owner.

**Source evidence**
- `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity:603-625` computes a boolean from `stand.targetPlantsPerAcre`, `planterDepthIn`, `downForcePsi` versus expected values. A `src`-wide grep returns exactly one match — the definition. `plantZone` (485-601) stamps those fields on the stand (558-566) but never calls the helper.
- The D/E plant commit (`crop-zone-commit.ts#applyZoneDECommit` plant case, ~867-960) threads `populationFactor`, `rowSpacingM`, `finalStandFraction` and variety traits into `plantZone`, but not `planterDepthIn`/`downForcePsi`, so the expected side of the parity check is not even available downstream today.

**Impact:** an advertised readiness/parity utility is dead. A planter-setting mismatch between the booking and the persisted zone stand cannot be detected or surfaced to the agent. Direct runtime impact is low, but it is exactly the kind of "helper without a live caller" the prompt excludes from an implemented loop.

**Exact fix**
1. In `crop-zones.ts#plantZone`, after `createCropStand` (548-575), call `zoneStandPlanterParity({ stand, expected: { targetPopulationPerAcre: input.targetPopulationPerAcre, planterDepthIn: input.planterDepthIn, downForcePsi: input.downForcePsi } })` and either throw `VALIDATION_ERROR` with the mismatched field name or attach a `planterParity` warning to the returned zone/order result.
2. Thread `planterDepthIn` and `downForcePsi` from `WorkOrderEffectData` into the plant-case `plantZone` call in `crop-zone-commit.ts#applyZoneDECommit` (~867-960) so the parity guard has both sides on the live path; if the product decision is to keep these advisory-only, delete the helper instead of leaving it uncalled.

**Positive regression:** a zoned plant with matching depth/downforce/population books, `plantZone` records parity `true`, and the zone stand carries the expected telemetry.

**Negative regression:** a caller-supplied depth or downforce that differs from the persisted stand fails parity and is rejected/warned with the named field; no stand is planted from the mismatched values.

---

## FZ-03 — Per-zone flower cut ledger and lot provenance are not invariant-checked (Medium)

**Status:** open. This is the missing flower-zone *invariant* the prompt asks to record at its owner.

**Source evidence**
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` validates flower cutting ledgers only on `field.cropStand` (lines 1141-1174: flower crop id requires `flowerCutting`; `expectedCutsPerYear`, `windows`, `maturityStage`, `cycleStartYearIndex` bounds). A `src`-wide grep for `flowerCutting` under `engine/state/` returns only this site plus the type definition in `storage-state.ts`.
- `src/farmbench/engine/field-zones.ts#assertFieldZones:73-172` is the zone validator and checks count, unique ids, acres, drainage, yield potential, spray/weed/pest/disease/progress bounds — but never `zone.cropStand.flowerCutting`.
- `src/farmbench/engine/state/storage-state.ts:146` persists `cutNumber` on lots, but no invariant validates it.
- Writers exist: `crop-zones.ts#harvestZone` writes per-zone `flowerCutting` (1469-1472) and `cutNumber` on the lot (1430).

**Impact:** a corrupt per-zone cut counter, a lost cut-window list, or an invalid `cutNumber` can reach settlement and sale without failing at the phase boundary. The persona's defining requirement — every cut/unit/grade/lot attributable to a zone and surviving a field rollup without loss — has no structural guard on the zone seam.

**Exact fix**
Add `assertZoneFlowerCutState(field, zones, clock)` (new exported helper in `src/farmbench/engine/field-zones.ts`, called from `assertFieldZones` at line 172 or directly from `assertStateInvariants` alongside the existing field-stand flower check) that, for each `field.zones[].cropStand`:
- requires a `flowerCutting` ledger when `isFlowerCropId(cropId)` and forbids it otherwise;
- requires integer `expectedCutsPerYear` ≥ 1, `windows.length` ≥ 1, `cutsThisYear` integer in `0..expectedCutsPerYear`, `maturityStage === 'flowering'`, finite non-negative `cycleStartYearIndex` and `cycleStartDay` in `1..365`, mirroring `invariants.ts:1146-1174`;
- checks each flower inventory lot whose `zoneId` (or parsed `L-{field}-{zone}-...` id) matches the zone has an integer `cutNumber` in `1..expectedCutsPerYear` and a persisted flower grade from `flower-quality.ts#persistedFlowerSaleGrade`.

**Positive regression:** a valid zoned flower stand with cut ledger and cut-indexed lots passes `assertStateInvariants` after a tick, after Night and across the year boundary.

**Negative regression:** a zone with `cutsThisYear = -1`, `cutsThisYear > expectedCutsPerYear`, an empty window array, or a lot with `cutNumber = 0` throws a `TypeError` naming field and zone before settlement.

---

## FZ-04 — `get_zone_detail` reports whole-field stage and omits per-zone flower telemetry (Medium)

**Status:** open.

**Source evidence**
- `src/farmbench/tools/registry/observability.ts#getZoneDetail:1221-1387` casts `field.zones` to a shallow shape without `cropStand` (1279-1289), then reports `cropId: zone.cropId ?? field.cropStand?.cropId ?? null` (1343) and `stage: field.cropStand?.stage ?? null` (1344). There is no `cutCount`, `flowerGrade`, `flowerQuality` or per-zone `gddAccrued` field anywhere in the response (1336-1371).
- The tool description (1228-1229) advertises "per-zone soil/stand/prescription/progress", and the work-order tools explicitly tell the agent to discover zone ids with `get_zone_detail` (`registry-work-order-planting.ts:1859`, `registry-work-order-harvest.ts:696,755`).
- `get_zone_alerts` does carry the per-zone flower line (`zone-observability.ts:637-657`), so the data exists elsewhere; it is the advertised detail tool that omits it.

**Impact:** the primary orientation tool cannot disclose a zoned flower stand's stage, cut number or grade. The agent must cross-reference alerts, creating material friction in the "enumerate zones, stands and next enabling tool before planting" gate.

**Exact fix**
In `getZoneDetail`, include `cropStand` in the zone projection type and, for `zone.cropStand !== undefined`, emit `stage: zone.cropStand.stage`, `gddAccrued`/`gddTarget`, and for flowers `cutsThisYear`, `expectedCutsPerYear` (from `zone.cropStand.flowerCutting`) and `flowerGrade` from the zone's latest lot via `flower-quality.ts#persistedFlowerSaleGrade`; keep `field.cropStand` only as a legacy fallback for unzoned fields. Update the tool description and any generated `detail` argument vocabulary in `tools/input-schema-fallbacks.ts` to match.

**Positive regression:** `get_zone_detail(zoneId=Z-01)` on a flowering `cut_flowers` zone returns `stage: 'flowering'`, `cutsThisYear`, `expectedCutsPerYear` and a florist grade.

**Negative regression:** an unknown zone id still returns `ZONE_NOT_FOUND` with `enablingTool: 'get_zone_detail'`; a non-flower zone returns no flower-specific fields and retains today's legacy shape.

---

## FZ-05 — `flowerHarvestGrade` heat term has no caller supplying `floweringHotDays` (Low)

**Status:** open. This is **distinct** from the resolved "flower heat branch is missing" item: the branch now exists; the remaining gap is that the sole harvest-grade caller never feeds it.

**Source evidence**
- `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade:56-80` computes `heatLossPct` from `FLOWERING_HEAT_RULES[input.cropId]` when `input.floweringHotDays` is finite; `evaluateFlowerQuality` (85-130) passes the whole input through, and `flower-quality.ts` is the only place `flowerHarvestGrade` is called.
- `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` (flower branch 920-959) is the **only** caller of `evaluateFlowerQuality` (grep: two matches total). It supplies `cumulativeQuality`, infection, hail, frost, water stress and `delayedDays`, but **not `floweringHotDays`**, so `heatLossPct` is always 0 in the live harvest path (whole-field and zoned alike).
- Heat is not entirely absent: `crop-zones.ts#advanceZoneTick:725-755,800-812` feeds `heatGroup` and `floweringHotDays` to `evaluateCropKillGates` and multiplies `thermalQuality` by `kill.floweringHeatFactor`; agronomy does the analogous whole-field pass. So heat reaches cumulative quality and can kill the stand; only the explicit grade haircut in `flowerHarvestGrade` is dead.
- `lat.md/flowers.md:39` states the grade "scores ... the `FLOWERING_HEAT_RULES` band for persisted flowering hot days", which the current caller does not deliver.

**Impact:** the published explicit flowering-heat grade loss never fires; a hot bloom only affects grade indirectly through the shared kill-gate quality multiplier. Low because the mechanic is partially live and no money is minted, but it is documented behaviour that does not happen.

**Exact fix**
In `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay`, flower branch (~920-932), add `floweringHotDays: input.stand.floweringHotDays ?? 0` to the `evaluateFlowerQuality` input (extend `HarvestQualityInput` in `flower-quality.ts` if the `stand` type does not already expose it — `CropStand` does, `phenology.ts:267`). In the same edit, single-source the policy: decide and document whether the kill-gate `floweringHeatFactor` and the grade `heatLossPct` both apply, and if so bound the combined loss, so the same hot days are not silently double-charged.

**Positive regression:** a flower stand with persisted `floweringHotDays` at/above its rule's `minimumHotDays` and a grade near a ladder boundary settles at the published lower grade; zero-hot-day stands keep the current grade.

**Negative regression:** a stand with no `floweringHotDays` field produces exactly today's quality, grade and value (byte-identical lot value) — proving the added argument is neutral when absent.

---

## FZ-06 — `get_zone_alerts` description omits `FLOWER_CUT_STATUS` (Low)

**Status:** open. Documentation/schema drift introduced by the ZO-05 fix; ZO-05 itself is resolved and not reopened.

**Source evidence**
- `src/farmbench/tools/registry/observability.ts#getZoneAlerts:1523-1531` description lists only `ZONE_COMPLETE / ZONE_STRESS_ALERT / PEN_HEALTH_ALERT / WITHDRAWAL_ACTIVE`, and accepts an optional `type` filter (1546-1550).
- `src/farmbench/engine/zone-observability.ts#buildZoneAlerts:637-657` emits `type: 'FLOWER_CUT_STATUS'`.

**Impact:** an agent that follows the description and filters `get_zone_alerts` by an advertised `type` will never request the flower cut-status line, even though it is the only alert that reports per-zone cut count, grade and vase life.

**Exact fix**
Add `FLOWER_CUT_STATUS` to the description in `src/farmbench/tools/registry/observability.ts#getZoneAlerts` (line 1531) and to any `type` enum/fallback vocabulary for that tool in `src/farmbench/tools/input-schema-fallbacks.ts`.

**Positive regression:** `get_zone_alerts(type='FLOWER_CUT_STATUS')` returns the per-zone flower line with `cutCount`/`flowerGrade`/`vaseLifeDaysRemaining`.

**Negative regression:** an unknown `type` still returns an empty, well-formed page (`alerts: []`, `total: 0`) without an error.
