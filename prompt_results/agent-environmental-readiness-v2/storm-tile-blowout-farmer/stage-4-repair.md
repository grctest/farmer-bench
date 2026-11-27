# Stage 4 — Repair

Question: can the agent order repairs that restore capacity at a cost?

## Design intent

`lat.md/land-water.md#Drainage` says `repairTileBlowout` restores capacity; `lat.md/tool-domains.md#Work-order tools` says proposals must be bound before becoming chargeable work.

## What works (source-verified)

- Public tool `repair_tile` (`tools/registry/infrastructure.ts:883-945`, order 60.02, phase `M/A/E`) requires `tileBlowout === true` (`NO_BLOWOUT` otherwise), computes engine-derived `tileBlowoutRepairCostCents`, rejects insufficient cash, posts `structures`/`cash`, calls `repairTileBlowout`, and reports `restoredDrainageMmPerDay` from `effectiveDrainageCoefficientMmPerDay` (`:938-939`). Fallback schema supports `fieldId`, `field_id`, `repairCostCents`, `machine_id`, `operator` (handler ignores caller cost).
- Work-order path: `src/farmbench/engine/crop-interventions.ts#applyTileRepairCompletion` (`:156-184`) calls `repairTileBlowout` and posts the same engine-derived cost when the queued `repair_tile` order completes.
- `repairTileBlowout` clears `tileBlowout` and `outletBlocked` and floors tile condition at 0.9 (`tile-drainage.ts:574-582`), so capacity genuinely returns.

## What is broken / missing for an AI agent

- **Medium:** the two repair paths are not mutually exclusive. The public tool does not cancel the auto-queued `repair_tile` work order from `agronomy-field-weather.ts:182-195`; if that order later completes, `applyTileRepairCompletion` calls `repairTileBlowout` again and posts a **second** 8%-of-install cost. There is no `lastRepairEventId`/idempotency check in `applyTileRepairCompletion`.
- The public tool reports `repairCostCents` but not the opportunity cost of keeping the queued work order active; an agent cannot know to cancel it (`cancel_work_order` exists but no hint is emitted).

## How to fix

- Make `repair_tile` cancel any open `repair_tile` work order for the field in the same mutation, or add an idempotency stamp checked by `applyTileRepairCompletion`.
- Return `cancelledWorkOrderIds` in the tool result data.
