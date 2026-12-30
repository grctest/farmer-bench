# Repair

## Scope

`repairTileBlowout`; can the agent order repairs that restore capacity at a cost?

## Evidence

- `source-verified`
- `runtime-probed` (seed 5 day 211 via `repair_tile`: `probes/probe-nightly-storm.seed5.out`)

## What works

- `src/farmbench/engine/tile-drainage.ts#repairTileBlowout` (line 737):
  clears `tileBlowout` and `outletBlocked`, sets
  `tileCondition = max(0.9, prior)`, `waterwayCondition = max(0.9, prior)` and drops
  `tileBlowoutDetail`. A repair therefore restores capacity to **90% of design** (not
  100%) and also restores the waterway to 90%.
- `src/farmbench/tools/registry/infrastructure.ts:1147` (`repair_tile`):
  - refuses `NO_BLOWOUT` when the field is not blown out;
  - prices the repair with `tileBlowoutRepairCostCents` (acres × installCostPerAcre × 0.08);
  - posts a balanced ledger entry (debit `structures`, credit `cash`) and updates
    `finance.cashCents`;
  - returns `{ fieldId, repairCostCents, restoredDrainageMmPerDay }`;
  - if a pending `repair_tile` work order is bound to the field, it marks that order
    `complete` with `effectData.repairCostCents: 0` so the work-order completion path
    cannot charge a second time.
- `applyTileRepairCompletion` (`src/farmbench/engine/crop-interventions.ts:178`) is the
  work-order settlement authority: it applies the repair and posts the order's cost only
  when `repairCostCents > 0`.
- `repair_tile` refuses with `INSUFFICIENT_CASH` and names `borrow_operating_line` when the
  bill exceeds cash.

## Runtime (seed 5, F-001, day 211)

```
repair_tile { field_id: 'F-001' }
→ OK
{ fieldId: 'F-001', repairCostCents: 304000, restoredDrainageMmPerDay: 10.8 }
cashDelta: -304000 cents ($3,040)
status after: tileBlowout false, tileConditionPct 90,
              effectiveDrainageMmPerDay 10.8, waterwayConditionPct 90,
              enablingTool manage_water_ops
```

Cost basis: 40 acres × 95,000 c/ac × 0.08 = 304,000 c ($3,040). A full install is
3,800,000 c ($38,000), so the repair is 8% of the install and restores 90% of capacity
(12 → 10.8 mm/day).

## What is broken or missing

- **No auto-generated repair order** exists (see [03-blowout.md](03-blowout.md)); the
  "bound pending order" branch in `repair_tile` is dead in normal play. Direct repair is
  the only path and it works.
- **The repair does not restore to 100%**: `tileCondition` is floored at 0.9, so the agent
  pays $3,040 and still loses 10% capacity (and 10% of the tile's NAV book value) for the
  rest of the year. The docs say "a paid repair restores both assets together" and
  "restores capacity" without mentioning the 90% ceiling. This is a reasonable design but
  should be documented in `get_drainage_status`/`repair_tile` output.
- **Double-charge caveat from the prior pass**: re-checked and **not reproducible** in the
  current source. `repair_tile` posts exactly one ledger entry and zeroes any bound
  work-order cost (`infrastructure.ts:1185-1220`); no other producer exists.
- **Waterway restoration caveat from the prior pass**: re-checked and **resolved**.
  `repairTileBlowout` sets `waterwayCondition = max(0.9, prior)` (tile-drainage.ts:744-748).

## How to fix

- Add the documented work order in `settleFieldWeatherAndSoil` (or delete the dead path).
- Include `repairCostCents` and `restoredConditionPct` in the blowout alert and
  `get_drainage_status` row so the agent can budget before calling.
- Document the 90% post-repair condition in `lat.md/land-water.md#Drainage`.
