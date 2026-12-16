# Stage 4 — Repair

Question: can the agent order repairs that restore capacity at a cost?

## What works

- **source-verified** `repair_tile` (`src/farmbench/tools/registry/infrastructure.ts:1044`)
  refuses when there is no blowout (`NO_BLOWOUT`) or not enough cash (`INSUFFICIENT_CASH` with
  `borrow_operating_line`), posts a balanced `structures`/`cash` entry for the engine-derived
  `tileBlowoutRepairCostCents`, calls `repairTileBlowout`, and reports the restored
  `effectiveDrainageMmPerDay`.
- **source-verified** `repairTileBlowout` sets `tileBlowout: false`, clears the blocked
  outlet and raises `tileCondition` to at least 0.9; the queued work order is completed and
  its `repairCostCents` set to 0 so completion does not charge again.

## Gaps

- **source-verified** `repairTileBlowout` never restores `waterwayCondition` (the prompt's
  "[High] repair never restores the waterway" is confirmed). The waterway stays degraded after
  the repair and continues to drive sediment loss.
- **source-verified** the direct tool zeroes only the *first* matching non-terminal repair
  order; if two repair orders exist for one field, the second still charges
  `repairCostCents` at completion, and `applyTileRepairCompletion` does not check
  `tileBlowout` before posting, so a repair can be charged twice for one blowout.
- Repairing directly bypasses the machine/operator/labour that the work order would have consumed; it is a cash-only shortcut.

## Fix

- `src/farmbench/engine/tile-drainage.ts#repairTileBlowout`: restore `waterwayCondition` to at
  least its design value (or a repaired fraction).
- `src/farmbench/engine/crop-interventions.ts#applyTileRepairCompletion`: return early unless
  `field.drainage.tileBlowout === true`, and zero every matching order, or refuse a second
  order at creation.
