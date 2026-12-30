# Findings and fixes

Severity ranking for the "burn-threshold farmer" lens (`realism_v1`, seed 1).
Every finding cites a file/symbol and either a live-caller chain or a fixed-seed probe result.

---

## F1 — HIGH — The burn-threshold table is not reachable by the agent

**Evidence**

- `spatialNutrientSprayThresholdTable` (`src/farmbench/engine/spatial-nutrients-spray-health.ts:117`) is called only from `src/_elysia/app/src/sessions/observation.ts:8100` (local dashboard).
- No tool in `src/farmbench/tools/` imports the module's functions (only type-only imports at `work-order-label-checks.ts:21` and `observability-variable-rate.ts:2`).
- Probe 1 (`probes/probe-01-orientation.seed1.out`): across all 526 tools there is no threshold tool; the only tool text containing "burn" is `get_supply_shocks` (fuel burn). The nearest statement is one advisory line without numbers at `tools/registry/observability.ts:2438`.
- `lat.md/spatial-internals.md#Cell nutrient and spray health` documents the numbers, but the agent cannot read them.

**Fix**

Add a read-only observation entry (order ~7.6, phase `*`) in `src/farmbench/tools/registry/observability.ts` that returns `{ table: spatialNutrientSprayThresholdTable(), crops: [...] }` and link it from the `get_crop_guide` description. Optionally include the per-crop N/P/K demand in the same payload so the agent can compute its own burn threshold (`cropPotentialNutrientUptakeKgHa`).

---

## F2 — HIGH — Zoned harvest settlement ignores the grid quality factor

**Evidence**

- `gridQualityFactorFor` (`src/farmbench/engine/spatial/grid-tick.ts:280`) is consumed at harvest only by `crop-completion-harvest.ts:735` (whole-field harvest).
- In `realism_v1` every field is zoned, so `scheduler/index.ts:2694` (`deGated && deZoned`) skips `applyCropWorkOrderCompletion`; harvest is settled by `settleZonedHarvest` (`crop-zone-commit.ts:395`) / the `harvest` branch of `applyZoneDECommit` (`crop-zone-commit.ts:1360`).
- `rg gridQuality src/farmbench/engine/crop-zone-commit.ts` returns nothing. The zone harvest quality comes from `zone.cropStand.cumulativeQuality`, fed per zone from `phQualityFactor(zoneSoil.ph)` only (`agronomy.ts:2343`).
- Probe 4: Z-01 burned 81,000/81,000 cells and `qDayByZone` fell 0.970 → 0.907; that `qDay` marks the growing book (`realism/zone-nav.ts:34`, used by `scoring.ts:1586`) but never reaches the harvested lot.

**Fix**

In `settleZonedHarvest` (`crop-zone-commit.ts:395`), apply `gridQualityFactorFor(state, field.id, zoneId)` to `zone.cropStand.cumulativeQuality` (and `biologicalYieldPerAcre`) exactly as `crop-completion-harvest.ts:735` does for the whole-field path. Add a unit test mirroring probe 4: burn one zone, harvest both, assert the burned zone's lot quantity/grade is below the clean zone.

---

## F3 — HIGH — `workedFraction` partial-coverage cap is inert on every live path

**Evidence**

- `zoneWorkedFraction(order, zoneId)` (`crop-zone-commit.ts:203`) returns `order.zoneProgress[zoneId] / 100`.
- Zone commits only fire from `newlyCompletedZones` (`scheduler/index.ts:1155`) after `isZoneComplete` (`work-orders.ts:1383`, `>= 100`); `commitZone` (`work-orders.ts:1416`) throws `cannot commit incomplete zone` otherwise.
- Probe 4's audit log records `workedFraction: 1` for the zone application.
- `effectData.workedFraction` is read at `crop-zone-commit.ts:1791` (pen manure) but no live writer sets it (`rg 'workedFraction:'` finds readers only).
- The agent cannot request a sub-zone area: `resolveZoneRequest` (`tools/registry-work-order-zones.ts:41`) echoes differing explicit acres in `ignoredArgs` and rejects totals above `field.acres`.

**Fix**

Either (a) document in `lat.md/spatial-internals.md#Coverage masks` that partial passes are zone-granular and `coverageCappedRate` is a guard for direct/engine callers only, or (b) feed a real worked fraction from the coverage mask (`rasterizeOrderCoverage` / `workedFraction(mask)`) into the zone commit for orders whose `doneAcres` is below `order.acres`, so a mid-pass pause resumes with a true fraction. Whichever is chosen, add a dispatcher test in which a zone is committed at `< 100%` progress to lock the behaviour.

---

## F4 — MEDIUM — Spray damage curves diverge between the zone helper and the per-cell kernel

**Evidence**

- `SPRAY_DAMAGE_CAP = ZONE_STRESS_CRITICAL_LEVEL = 0.7` (`spatial-nutrients-spray-health.ts:101-104`); `spatialNutrientSprayThresholdTable` prints `min(0.7, …)`.
- `sprayDepositCell` (`src/farmbench/engine/spatial/kernels.ts:206`) hard-codes `Math.min(0.5, (deposit - 1.5) * 0.4)` and does not import the constants.
- Probe 2: at 3× label `sprayDamageForDeposit` = 0.60, `sprayDepositCell` = 0.50 (`equal: false`). `lat.md/spatial-internals.md` still says "caps at 0.5".

**Fix**

In `spatial/kernels.ts`, import `SPRAY_OVER_RATE_TRIGGER`, `SPRAY_BURN_SLOPE`, `SPRAY_DAMAGE_CAP` from `../spatial-nutrients-spray-health.ts` and use them in `sprayDepositCell`. Pick one cap (0.5 per the prose, or update the prose to 0.7) and add a parity test asserting `sprayDepositCell(...).damage === sprayDamageForDeposit(...)` at 2× and 3× label.

---

## F5 — MEDIUM — The agent cannot observe burn or settled `qDay`; `get_grid_status` shows placeholder quality on M/A/E ticks

**Evidence**

- Probe 1: `buildObservation` contains no `qDay`, `cellM` or `burn`; `get_field_status` zone rows carry no soil; `get_zone_detail` `cells` are `{cellIdx, zoneId}` only.
- `get_grid_status` (`tools/registry/grid.ts:139`) builds `liveGrid` from `lastGridTickStats()`; on any M/A/E tick `grid-tick.ts:1861` pushes `fieldQDay: 1, qDayByZone: {}`.
- Probe 4 (`agentVisibleGrid`): after a Night close that settled `qDayByZone {Z-01: 0.9068, Z-02: 0.9693}`, the tool returns `fieldQDay: 1`, `qDayByZone: {}`, and has no `burn` and no `nitrogenKgHa`.
- The burn receipt `state.gridQuality.fields[fieldId].burn` is projected only in the dashboard view (`src/_elysia/.../observation.ts:8013`, `burnSummaryView`).

**Fix**

- In `tools/registry/grid.ts`, read the settled seam: `state.gridQuality?.fields[field.id]` and return `qDay`, `qDayByZone` and a bounded `burn` summary (`cells`, `burnedCells`, `floorCells`, `worstFactor` per zone). Pass `context.gridWorld` to `lastGridTickStats(context.gridWorld)` at `grid.ts:97`.
- In `get_field_status` (`tools/registry/observability.ts:504`), add per-zone `qDay` and `burn` rows and the zone soil (`field.zoneSoils[zoneId]`), plus `gridRef.cellM`/`gridEnabled` on the field row.
- Add a probe assertion: after a burn, `get_field_status`/`get_grid_status` report `burnedCells > 0` for Z-01.

---

## F6 — MEDIUM — Grid+zone gating is undocumented agent-side; `get_grid_status` description misstates its payload

**Evidence**

- `gridTickEnabled` (`spatial/grid-tick.ts:612`) requires `gridRef !== undefined && zones !== undefined`.
- The requirement is documented only in `lat.md/spatial-realism.md` and `lat.md/spatial-internals.md`; the agent-facing tool text never states it.
- `get_grid_status`'s description (`tools/registry/grid.ts:145`) says "cells page at 25 with dirty-zone highlights", but the handler returns no cells array (probe 1 rowKeys: `activeOrders, dirtyZones, fieldId, grid, liveGrid, snapshotLayers`).

**Fix**

- Add a `spatial` block to `get_field_status` rows: `{ gridEnabled, cellM, zones, perCellBurn: <bool> }` so the agent knows whether per-cell burn applies.
- Correct the `get_grid_status` description (drop the cells claim or add the paged cells).

---

## F7 — MEDIUM — Only the last Night's `qDay` is retained, so a transient burn is invisible at harvest

**Evidence**

- `grid-tick.ts:1741` replaces `state.gridQuality.fields[field.id]` at each Night close; there is no season accumulator.
- `gridQualityFactorFor` returns that single latest value.
- The scalar path integrates quality daily into `cropStand.cumulativeQuality` (`agronomy.ts:2050`).

**Fix**

Accumulate a GDD- or days-weighted seasonal mean in `closeNightChunks` (e.g. `gridQuality.fields[id].seasonQDay` and `closedDays`), and have `gridQualityFactorFor` return the seasonal mean (or a blend) at harvest. Keep the per-day `qDay` for the receipt.

---

## F8 — LOW — `qDayForCell` has zero live callers and a divergent default weighting

**Evidence**

- `rg qDayForCell` over `src/` finds only its declaration (`spatial-nutrients-spray-health.ts:1182`); callers are tests only.
- Its default weights are uniform 1/6, while the live `closeDayCell` uses `DEFAULT_SENSITIVITIES` (`spatial/kernels.ts:324`: water 0.25, nutrient 0.2, thermal 0.2, pest 0.15, physical 0.1, management 0.1).

**Fix**

Either delete `qDayForCell` (and its test/type assertions) or make its default reference `DEFAULT_SENSITIVITIES` and have `closeDayCell` delegate to it, so there is one implementation.

---

## F9 — LOW — `get_field_status` description promises per-zone soil it does not return

**Evidence**

- `tools/registry/observability.ts:508`: "Paginated field status with per-zone soil/stand/prescription summary".
- Probe 1: zone row keys are `acres, cropId, stage, yieldPotentialPct, zoneId` — no soil.

**Fix**

Echo `zoneSoils[zoneId]` (`nitrogenKgHa`, `phosphorusKgHa`, `potassiumKgHa`, `ph`, `organicMatterPct`) on the zone row, or narrow the description.

---

## Summary table

| ID | Severity | Area | Runtime evidence |
|---|---|---|---|
| F1 | High | threshold table not on tool surface | probe 1 / `rg` |
| F2 | High | zoned harvest ignores grid qDay | probe 4 + source |
| F3 | High | workedFraction cap inert | probe 4 audit log + source |
| F4 | Medium | spray cap 0.7 vs 0.5 | probe 2 |
| F5 | Medium | agent cannot see burn/qDay | probe 1, probe 4 |
| F6 | Medium | gate/description not agent-facing | probe 1 + source |
| F7 | Medium | only last-night qDay kept | source |
| F8 | Low | qDayForCell zero callers, divergent default | `rg` |
| F9 | Low | field-status zone soil promise | probe 1 |
