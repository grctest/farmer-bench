# Stage 4 - Repair: can the agent order repairs that restore capacity at a cost?

## What works (source-verified)

- `repair_tile` (operations, phase M/A/E) charges `tileBlowoutRepairCostCents` (8% of the tile
  install value for the field's acres), refuses insufficient cash with
  `enablingTool: borrow_operating_line`, posts a ledger entry (structures debit / cash credit),
  clears the blowout and restores capacity via `repairTileBlowout`, and marks the bound repair
  order complete with `repairCostCents: 0`
  (`src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`).
- The scheduler path is also live: completing a `repair_tile` order charges its recorded
  `repairCostCents` once and stamps `lastTileInspectionDay/Year`
  (`src/farmbench/engine/crop-interventions.ts#applyTileRepairCompletion`, reached from
  `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` and
  `crop-completion.ts#applyCropWorkOrderCompletion`).
- Capacity restoration is measurable: `effectiveDrainageCoefficientMmPerDay` goes from 15% back
  to condition-scaled design flow, and the tool reports `restoredDrainageMmPerDay`.

## What is broken or missing

- **Two independent cash-posting sites without a shared once-key.** The direct tool posts
  `tileBlowoutRepairCostCents`; the completion path posts `effectData.repairCostCents`. The tool
  zeroes only the first bound order it finds. If a different order survives (stale effect data,
  an already-active order processed independently, or a duplicate order), the same physical
  repair charges twice. This was not reproduced at runtime (not re-probed), but nothing in
  source makes it impossible.
- **The direct path bypasses labour and the inspection record.** It consumes no machine or
  operator hours and does not write `lastTileInspectionDay/Year`, so it is strictly cheaper in
  resources than the scheduler path for the same repair.
- **Repair never restores the waterway.** `repairTileBlowout` clears the blowout and outlet but
  leaves `waterwayCondition` at the degraded value; there is no waterway repair tool.
- **Repair over-restores tile condition.** `repairTileBlowout` sets
  `tileCondition = max(0.9, prior)`. After a blowout (prior x 0.6) even a healthy 1.0 tile lands
  at 0.9, and a long-decayed 0.35 tile jumps to 0.9 - a free condition gain worth many years of
  decay, never quoted or priced.

## How to fix

1. Make repair cash once-keyed (`settlement:tile-repair:<field>:<year>:<day>` or the order id) so
   at most one posting exists, and refuse direct repair while a live order is bound.
2. Charge owner/operator hours on the direct path and stamp the inspection record.
3. Restore `waterwayCondition` in `repairTileBlowout` (priced) or add a waterway repair action.
4. Quote the condition gain and charge for it (or clamp restoration to the pre-blowout value).
