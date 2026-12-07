# Stage 4 - Failure

Trace storm blowout probability, automatic repair-order creation, direct repair, activation/recovery and duplicate prevention.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `repair_tile` at order 60.02; blowout visible in status and alerts. |
| Reachable | Pass | Requires a drainage record with `tileBlowout === true`; direct repair does not need the queued order. |
| Executed | Pass | Night applies the blowout and creates an order; `repair_tile` restores the record and posts cost. |
| Effective | Partial | Blowout throttles drainage to 15%; repair restores condition to at least 0.9. The queued order is unbound and cannot be activated by the scheduler alias. |
| Observable/recoverable | Pass | Alert says `repair_tile`; status names it. |
| Settled/durable | Pass | Repair cost posts; blowout flag clears; bound order is completed when present. |
| Repeatable/economical | Partial | Each blowout can be directly repaired, but the pending unbound order blocks new blowout rolls until handled. |

## Trace

- **Tool/schema:** `repair_tile` (`M/A/E`, `operations`), reads `fieldId`/`field_id` (`src/farmbench/tools/registry/infrastructure.ts:966-977`).
- **Registration/availability:** `infrastructureToolEntries` order 60.02; no `available` predicate.
- **Handler:** requires a field drainage record and `tileBlowout === true`; prices `tileBlowoutRepairCostCents`; checks cash; posts `structures`/cash; calls `repairTileBlowout`; completes any non-terminal bound `repair_tile` order with `repairCostCents: 0`, clearing machine/operator (`infrastructure.ts:978-1049`).
- **Engine mutation:** `stormTileBlowoutProbability` combines base probability with storm intensity (`src/farmbench/engine/tile-drainage.ts:517-556`). On a seeded hit, `applyTileBlowout` sets `tileBlowout`, clears outlet block, cuts tile condition to 60% and waterway to 70%, and returns the repair cost (`572-588`). `repairTileBlowout` clears the blowout/outlet and raises condition to at least 0.9 (`591-599`).
- **Scheduler/Night caller:** `settleFieldWeatherAndSoil` rolls the blowout during the agronomy tick, pushes a notice, and `createWorkOrder({ operation: 'construct', effectData: { kind: 'repair_tile' } })` (`src/farmbench/engine/agronomy-field-weather.ts:163-251`).
- **Persisted state/invariants:** `tileBlowout`, `tileCondition`, `waterwayCondition`, work order `effectData.kind: repair_tile`.
- **Observation/alert:** `tileBlowout` alert says effective drainage is throttled to 15% and names `repair_tile` (`src/farmbench/engine/observe-alerts.ts:1128-1134`).
- **Ledger/NAV:** repair debits `structures`, credits cash (`infrastructure.ts:990-1001`); same NAV gap as installation (IC-63-3).
- **Source symbol:** `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`; `src/farmbench/engine/tile-drainage.ts#applyTileBlowout`; `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`.
- **Evidence class:** source-verified.

## Stage result

Failure and direct recovery work. The auto-queued order is not scheduler-actionable without a `repair_tile` activation alias (IC-63-1).
