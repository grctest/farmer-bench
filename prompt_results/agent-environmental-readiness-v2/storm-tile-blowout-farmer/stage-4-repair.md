# Stage 4 — Repair

Question: can the agent order repairs that restore capacity at a cost?

## Design intent

`lat.md/land-water.md` and `lat.md/tool-domains.md` describe repair work orders and the operations tool group that restores drainage.

## What works (source-verified + runtime-probed)

- `tools/registry/infrastructure.ts#repair_tile` (`:885-943`) refuses a `/NO_BLOWOUT` or insufficient-cash case, calls `repairTileBlowout`, posts a structures/cash ledger pair, and returns the restored coefficient.
- `crop-interventions.ts#applyTileRepairCompletion` (`:157-211`) completes the queued work order, stamps inspection day/year and posts the recorded cost. **Runtime-probed:** tile condition 0.6→0.9 and effective drainage 0.70→7.02 mm/day.

## What is broken / missing for an AI agent

- **F-02:** the direct tool never cancels the `repair_tile` work order queued by the nightly loop (`agronomy-field-weather.ts:182-195`). Completing that order later calls `applyTileRepairCompletion`, which posts `effectData.repairCostCents` again — there is no idempotency stamp. The agent pays twice for one physical repair.
- **F-04:** `repairTileBlowout` (`tile-drainage.ts:581-589`) restores `tileCondition` but leaves `waterwayCondition` at 0.7 and `outletBlocked` false, so the repair is incomplete even though the tool reports success.

## How to fix

Cancel open `repair_tile` work orders for the field inside the `repair_tile` mutation, or add a `lastRepairEventId` stamp checked in `applyTileRepairCompletion`. Restore `waterwayCondition` in `repairTileBlowout`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **functional with documented gaps** against current source: `tools/registry/infrastructure.ts#repair_tile` (`:885-943`) refuses a `/NO_BLOWOUT` or insufficient-cash case, calls `repairTileBlowout`, posts a structures/cash ledger pair, and returns the restored coefficient. Governing symbols re-verified in `src/`: `blowoutProbabilityForField`, `runoffForField`. Leading caveat: [High] the profit lens prices soil fertility, direct repair can charge twice and repair never restores the waterway.
