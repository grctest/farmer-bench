# Stage 4: Failure — tile-drainage-farmer

## Stage verdict

Partially functional (source-verified).

## Scope

Storm blowout probability, automatic repair-order creation, `repair_tile`, activation/recovery, engine-derived repair cost and duplicate-repair prevention.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Seeded probability | `stormTileBlowoutProbability` uses weather rain/wind, slope, condition and outlet-blocked state; draw from the `weather` RNG stream | source-verified |
| Night application | `settleFieldWeatherAndSoil` applies `applyTileBlowout` once per field/day | source-verified |
| Notification | Unique `NOTICE-TILE-BLOWOUT-<field>-<year>-<day>` notice; alert names `repair_tile` | source-verified |
| Auto work order | `createWorkOrder` pushes a `construct` order with `effectData.kind:'repair_tile'` and engine-derived cost, but no machine/operator binding | source-verified |
| Duplicate guard | Existing open `repair_tile` work orders suppress new blowout rolls and notices | source-verified |
| Direct repair | `repair_tile` (`operations`, `M/A/E`) returns `NO_BLOWOUT` when none, charges `tileBlowoutRepairCostCents` and calls `repairTileBlowout` | source-verified |
| Completion path | `crop-completion` consumes `effectData.kind === 'repair_tile'` when an order runs | source-verified |
| Activation alias | No `repair_tile` operation/activation alias was found in work-order registration; `activate_work_order` needs a bound machine/operator the auto order lacks | source-verified |
| Ledger / NAV | Repair posts `structures`/cash once; drainage condition restored | source-verified |

## Positive path

A storm blows out tile, a notice and alert name `repair_tile`, and the direct tool restores drainage with one engine-derived charge.

## Negative / guard path

**M-63-1:** the auto-queued repair order cannot be activated by the agent because it has no bound resources and no alias; only the direct tool is actionable. A pending order also suppresses further blowout rolls, so relying on the queue leaves the field throttled.

## Exact source citations

- src/farmbench/engine/tile-drainage.ts#stormTileBlowoutProbability#applyTileBlowout#tileBlowoutRepairCostCents#repairTileBlowout
- src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil
- src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries (repair_tile)
- src/farmbench/engine/crop-completion.ts
- src/farmbench/engine/observe-alerts.ts

## Evidence labels

**source-verified** for all rows; prior TD-02 lead **historical**. No **runtime-probed** claim.

## Stage-specific findings

- **M-63-1 (Medium):** auto repair order is not agent-actionable.
