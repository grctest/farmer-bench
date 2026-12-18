# Findings and fixes — `fuel_tank` / `water_system`

Ranked Critical / High / Medium / Low. Every finding names the exact source authority to change and a paired positive and negative regression scenario. All statuses are **source-verified against current source**; none is `runtime-probed`.

| ID | Severity | Status | Title |
|---|---|---|---|
| FS-YARD-CAPACITY | High | Source-verified (open) | Yard fuel capacity ignores the persisted fuel tank |
| FS-WATER-THRESHOLD | Medium | Source-verified (open) | Water-system failure threshold disagrees with `STRUCTURE_FAILED_CONDITION_PCT` |
| FS-OPEN-NAV | Medium | Source-verified (open) | Opening NAV anchors exceed same-day cash realisation |
| FS-WATER-OBSERVABILITY | Low | Source-verified (open) | `waterSystemStatus` has no provider-facing status read and no observation field |
| FS-REPAIR-PREREQUISITE | Low | Source-verified (open) | Repair of the two utilities needs a loader construct chain absent at opening |
| FS-FUEL-INVARIANT | Low | Source-verified (open) | No fuel-litre / disposed-utility invariant in `assertStateInvariants` |

---

## FS-YARD-CAPACITY — Yard fuel capacity ignores the persisted fuel tank

**Severity:** High · **Status:** source-verified (open)

**Claim.** Every yard-fuel capacity decision uses the module constant `YARD_TANK_CAPACITY_L = 2000` (`src/farmbench/engine/machinery.ts#YARD_TANK_CAPACITY_L`), not the persisted `fuel_tank` structure's existence, `condition`, `capacity` or serviceability. `src/farmbench/tools/registry/machinery-logistics.ts#orderYardFuel` (lines ~1343–1362) refuses an order when `onHand + incoming + litres > YARD_TANK_CAPACITY_L`; the same constant gates the machine-refuel yard-source path (lines ~998–1011); `src/farmbench/engine/observe.ts#buildObservation` publishes `fuel.yardCapacityL` from the same constant. The refusal *reports* `structureId: 'fuel_tank'`, `structureCondition` and `structureCapacityL`, but those values are never used in the predicate. A flooded, failed or absent tank therefore still holds 2,000 L, and a persisted tank carrying a different capacity cannot change what the yard accepts.

**Evidence class:** source-verified. No runtime probe.

**Exact fix.** Introduce a single state-derived authority, e.g. `export function yardTankCapacityL(state: FarmState): number` in `src/farmbench/engine/machinery.ts`, returning `0` when no `fuel_tank` exists or `structureProvidesService(tank) === false`, otherwise the tank's persisted `capacity` (validated `capacityUnit === 'L'`). Replace `YARD_TANK_CAPACITY_L` in `#orderYardFuel`, the `refuel` yard-source branch of `src/farmbench/tools/registry/machinery-logistics.ts`, and `fuel.yardCapacityL` in `src/farmbench/engine/observe.ts#buildObservation`; keep the constant only as the published default spec. Mirror the derate in `src/farmbench/tools/registry/structures.ts#structureInUse` so a failed tank cannot supply fuel while still blocking its own sale.

**Regression scenarios.**
- Positive: flood-damage `fuel_tank` to condition ≤ `STRUCTURE_FAILED_CONDITION_PCT` (20) → yard capacity resolves to 0, `refuel`/`orderYardFuel` refuse with `TANK_CAPACITY` and a specific reason, and repairing the tank restores the 2,000 L limit.
- Negative: a sound 2,000 L `fuel_tank` at condition 80 keeps the current 2,000 L acceptance and 2,000 L observation figure byte-identically.

---

## FS-WATER-THRESHOLD — Water-system failure threshold disagrees with the shared structure threshold

**Severity:** Medium · **Status:** source-verified (open)

**Claim.** `src/farmbench/engine/water-operations.ts#waterSystemStatus` sets `failed = (structure !== undefined && condition <= 0) || pumpServiceFactor <= 0`. The shared fixed-structure service predicate is `structure.condition > STRUCTURE_FAILED_CONDITION_PCT` with `STRUCTURE_FAILED_CONDITION_PCT = 20` (`src/farmbench/engine/infrastructure-service.ts#STRUCTURE_FAILED_CONDITION_PCT`, consumed by `src/farmbench/engine/infrastructure-assets.ts#structureProvidesService`, `#barnCapacityLossHead`, `#flowerCoolerSpoilageFactor`). A `water_system` at condition 1–20 is therefore "serviceable" for stock water while the rest of the structure machinery treats it as failed. The opening water system is condition 70, so the divergence appears after a season of wear/storm damage rather than at day 0.

**Evidence class:** source-verified. No runtime probe.

**Exact fix.** In `src/farmbench/engine/water-operations.ts#waterSystemStatus`, replace `condition <= 0` with `!structureProvidesService(structure)` (and keep the explicit pump-failure branch), derive `supplyL = 0` whenever `failed`, and publish a `WATER_SYSTEM_FAILED` code with enabling tool `repair_structure` in `src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries status` and in the herd-tick notice already emitted by `src/farmbench/engine/livestock-tick.ts#herdHasTickReserves`.

**Regression scenarios.**
- Positive: `water_system.condition = 15` → `waterSystemStatus.failed === true`, `supplyL === 0`, herd tick emits `WATER_SYSTEM_FAILED` and the animal loses condition.
- Negative: `water_system.condition = 35` with a serviceable pump → unchanged supply and no failure code.

---

## FS-OPEN-NAV — Opening NAV anchors exceed same-day cash realisation

**Severity:** Medium · **Status:** source-verified (open)

**Claim.** `src/farmbench/engine/scenario.ts#STRUCTURES` records `fuel_tank.resaleValueCents = 300000` at condition 80 and `water_system.resaleValueCents = 500000` at condition 70. With no `fullResaleValueCents` stamp, `src/farmbench/engine/machinery.ts#assetFullConditionValueCents` back-solves a full basis (`resale × 100 / condition`), so `structureResaleValueAtCondition` returns exactly 300,000¢ and 500,000¢ gross. `src/farmbench/engine/scoring.ts#structureNavBasisCents`/`#structureWriteDownCents` count those anchors at par in the `structures` NAV bucket. But `src/farmbench/tools/registry/structures.ts#sell_structure` nets the quote through `src/farmbench/engine/machinery.ts#auctionSettlement` (3% commission + 15,000¢ transport), so same-day cash is 276,000¢ (tank) and 470,000¢ (water system): 24,000¢ and 30,000¢ below the NAV anchors. The gap is deterministic and shared by every structure disposal, but it makes these two opening assets look 6–8% richer than they can realise.

**Evidence class:** source-verified arithmetic. No runtime probe.

**Exact fix.** Either stamp `fullResaleValueCents` explicitly on both opening rows in `src/farmbench/engine/scenario.ts#STRUCTURES` from the condition-adjusted anchor and have `src/farmbench/engine/scoring.ts#structureNavBasisCents` apply the same `auctionSettlement` net as the sale path, or publish a documented `structureRealisableCents` view so the holding mark and the disposal mark are not read as the same number. Do not change the sale quote (it is the single authority).

**Regression scenarios.**
- Positive: day-0 NAV `structures` delta for the tank equals 276,000¢ when sold (or the disclosure names the 24,000¢ commission/transport haircut).
- Negative: a flooded/damaged utility still realises strictly less than a sound one because condition scales the same gross basis.

---

## FS-WATER-OBSERVABILITY — `waterSystemStatus` has no provider-facing status read and no observation field

**Severity:** Low · **Status:** source-verified (open)

**Claim.** `src/farmbench/engine/water-operations.ts#waterSystemStatus` is the authoritative supply/freeze/failure/pump readout and has a live caller in `src/farmbench/engine/livestock-tick.ts#herdHasTickReserves`, but `src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries` `status` returns frost arms, trough checks, pivots, outlets and alert ids — not `supplyL`, `freezeFraction`, `failed`, `pumpServiceFactor` or `heaterEffective`. `src/farmbench/engine/observe.ts#buildObservation` publishes a rich `fuel` block (yard litres, reserve, quote, fee, elevator premium, tiers) but no stock-water block. The agent learns freeze reactively from `manage_water_ops trough` results and `STOCK_WATER_FROZEN`/`WATER_SYSTEM_FAILED` notices; a general weather forecast exists but no water-specific pre-freeze forecast is disclosed.

**Evidence class:** source-verified. No runtime probe.

**Exact fix.** Add a `stockWater` projection to `src/farmbench/engine/observe.ts#buildObservation` that calls `waterSystemStatus` per herd with tomorrow's `dailyWeather(seed, day + 1).tMinC`, publishing `supplyL`, `freezeFraction`, `heaterEffective`, `failed`, `failedPumpAssetIds` and `enablingTool: 'manage_water_ops'`; surface the same fields from `manage_water_ops action:status` when a `herdId` is supplied.

**Regression scenarios.**
- Positive: on the eve of a hard freeze, observation discloses `freezeFraction > 0` and the `heater` enabling tool before the herd refuses water.
- Negative: a warm day publishes `freezeFraction === 0` and no freeze alert.

---

## FS-REPAIR-PREREQUISITE — Repair of the two utilities needs a loader construct chain absent at opening

**Severity:** Low · **Status:** source-verified (open)

**Claim.** `src/farmbench/tools/registry/machinery-repair.ts#repairStructureToolEntries` exposes exactly one `repair_structure` entry (order 46.5, domain `machinery`, phase `M/A/E`, provider-visible; its generated provider schema includes `structureId`/`structure_id`/`conditionGain`, per `src/farmbench/tools/input-schema-fallbacks.json`). The handler requires `constructReady === true`, a `complete` `construct` work order whose `effectData.structureId` matches, and a delivered, serviceable loader with the `construct` capability. Neither opening utility carries `constructReady`/`lastConstructWorkOrderId` (`src/farmbench/engine/scenario.ts#STRUCTURES`), and the opening `starting_fleet` in `src/farmbench/catalog/data/equipment.json` has no `skid_loader` (the only catalog loader with `construct`). A damaged tank or water system can be repaired only after buying a loader, running a construct order to completion (which itself adds +10 condition for free through `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction`), and then calling repair. The tool description names "water system" but not "fuel tank".

**Evidence class:** source-verified. No runtime probe.

**Exact fix.** Either seed `constructReady: true` with a valid no-op construct record for the two opening utilities in `src/farmbench/engine/scenario.ts#STRUCTURES`, or add a direct condition-price branch to the `#repair_structure` handler that charges from `assetFullConditionValueCents` without a loader gate for `fuel_tank`/`water_system`; update the tool description and the observation `enablingTool` hint to name the full prerequisite chain.

**Regression scenarios.**
- Positive: a storm-damaged `fuel_tank` is restorable from the opening state without buying new equipment.
- Negative: a sound utility at condition 100 still returns `STRUCTURE_AT_FULL_CONDITION` and posts no cash.

---

## FS-FUEL-INVARIANT — No fuel-litre / disposed-utility invariant in `assertStateInvariants`

**Severity:** Low · **Status:** source-verified (open)

**Claim.** `src/farmbench/engine/state/invariants.ts#assertStateInvariants` checks id uniqueness, finite numeric values, storage references and scheduled-item timing, but has no diesel-litre conservation check and no guard tying a `fuel_delivery` to its `prepaid_expenses` posting or to a live `fuel_tank`. Double-delivery safety is instead handler-local (`src/farmbench/engine/machinery-system.ts#deliverDueFuel` checks `inventory.some(lot.id === order.inventoryLotId)` before posting), and once-key safety lives in `src/farmbench/engine/ledger.ts#hasLedgerOnceKey`/`#postOnceKeyedLedgerEntry`. Disposal safety lives in `src/farmbench/tools/registry/structures.ts#structureInUse`. None of these is re-asserted at the invariant boundary that runs after every tool invoke (`src/farmbench/runner/dispatcher.ts` line ~1620) and every tick (`src/farmbench/engine/tick.ts#runTick`).

**Evidence class:** source-verified. No runtime probe.

**Exact fix.** Add a bounded invariant in `src/farmbench/engine/state/invariants.ts#assertStateInvariants`: (a) no two scheduled `fuel_delivery` items share an `inventoryLotId`, and no delivery's `inventoryLotId` already exists in `inventory`; (b) a `fuel_delivery` in transit implies a live `fuel_tank`; (c) a sold `fuel_tank` has no pending delivery and no diesel lot with `storageStructureId === 'fuel_tank'`. Keep the check structural (do not attempt to reconstruct burned litres from machine work).

**Regression scenarios.**
- Positive: a crafted duplicate delivery lot id is rejected with `INVARIANT_VIOLATION` at the dispatcher boundary and state is unchanged.
- Negative: a normal scheduled delivery followed by `#deliverDueFuel` on the due morning passes the invariant unchanged.

---

## Resolved since prior audit

These items were open in earlier packs or called out as caveats in the prompt's post-remediation notes; they are **verified present in current source** and are **not** re-reported as open. Each is source-verified unless marked otherwise.

| Historical ID | Current source evidence |
|---|---|
| COMMON-06 (`recommendationId` absent from closed `buy_machine` schema) | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` admits `recommendationId` for `get_advice` (lines ~1366–1371), with the snake_case alias normalized by `#normalizeToolArgKeys`. |
| COMMON-08 (lay-up silent Night no-op) | `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` (order 72.8, provider-visible, hand-written closed schema) returns `NO_COVERED_STORAGE` / `SHED_FAILED` (lines ~1571–1578) and posts the storage-prep line; no longer a silent no-op. |
| "Invariants only at effect/tick boundaries" | `src/farmbench/runner/dispatcher.ts` line ~1620 calls `assertStateInvariants(nextState)` on post-invoke state; `src/farmbench/engine/tick.ts#runTick` also validates after each tick. |
| F-EQ-02 (odometer live only in realism) | `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` is called unconditionally at line ~671 in every phase/ruleset. |
| Absent-symbol claims | `scheduleFuelDelivery` (`src/farmbench/tools/registry/machinery-logistics.ts#scheduleFuelDelivery`, live callers at lines ~1118 and ~1376), `dieselQuoteCentsPerL` (`src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL`, live callers in `machinery-logistics.ts`, `inputs.ts`, `observe.ts`, `scheduler/index.ts`, `machinery.ts`), and `FUEL_TANK_RESERVE_L = 5` (`src/farmbench/engine/machinery.ts#FUEL_TANK_RESERVE_L`, live callers in `fuelBurnAgainstReserve`, `lowFuelReserveObservation`, `machinery-system.ts`, `registry/machinery.ts`). |
| Previous pack's "Historical, not re-verified" FS-01 / FS-02 / FS-03 | Re-derived from current source in this pack; they remain open with the severities above, not resolved. |

Back to the [pack index](README.md).
