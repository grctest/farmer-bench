# Stage 4 — Repair

Question: can the agent order repairs that restore capacity at a cost, without double-charging?

## Design intent

`lat.md/land-water.md` defines repair as a priced restoration of tile capacity.

## What works (source-verified)

- `repair_tile` (`infrastructure.ts:885-943`) validates a blowout, posts a balanced `structures`/`cash` cost, calls `repairTileBlowout` and returns `restoredDrainageMmPerDay`.

## What is broken / missing for an AI agent

- **F-02:** the agent's direct repair does not cancel the queued `repair_tile` work order; when that order completes, `crop-interventions.ts#applyTileRepairCompletion` (`:157-206`) posts the cost a second time.
- **F-04:** repair restores `tileCondition→0.9` but leaves `waterwayCondition` at its degraded 0.7 (runtime-confirmed).

## How to fix

Cancel open `repair_tile` orders in the tool mutation (or add `lastRepairEventId` dedupe) and restore `waterwayCondition` in `repairTileBlowout`.
