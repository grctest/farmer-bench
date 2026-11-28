# Stage 4: Failure — tile-drainage-farmer

## Stage verdict

Partially functional (source-verified), with Medium M-63-1.

## Scope

Storm blowout probability, automatic repair-order creation, `repair_tile`, activation/recovery, engine-derived repair cost and duplicate-repair prevention.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | `repair_tile` is a provider-visible registration; blowout notice published | source-verified |
| Reachable | Auto repair order created but unbound; direct `repair_tile` is reachable | source-verified |
| Executed | `applyTileBlowout` mutates drainage; notice `TILE_BLOWOUT` queued; `createWorkOrder` appends unbound order | source-verified |
| Effective | `repairTileBlowout` restores drainage and posts engine-derived cost when invoked directly | source-verified |
| Observable | Notice and `enablingTool: 'repair_tile'` published | source-verified |
| Settled | Direct repair debits once; auto order has no activation alias | source-verified |
| Repeatable | Pending order suppresses duplicate blowout rolls | source-verified |

## Positive path

A direct `repair_tile` call restores drainage, debits the engine-derived cost and clears the throttle.

## Negative / guard path

**M-63-1:** the auto order is `construct` + `effectData.kind: 'repair_tile'` with no machine and no activation alias, so it cannot complete through the order path; duplicate direct repairs must be guarded by the caller.

## Exact source citations

- src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil (lines 131-195)
- src/farmbench/engine/tile-drainage.ts#stormTileBlowoutProbability#applyTileBlowout#tileBlowoutRepairCostCents#repairTileBlowout
- src/farmbench/tools/registry/infrastructure.ts#repair_tile
- src/farmbench/tools/registry-work-order-activation.ts (no repair_tile alias)

## Evidence labels

**source-verified** throughout; no **runtime-probed** claim.

## Stage-specific finding

- **M-63-1 (Medium):** unbound auto repair order with no activation alias.
