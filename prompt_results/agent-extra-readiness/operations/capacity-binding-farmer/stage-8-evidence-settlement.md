# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that binding holds, or is it cosmetic?

## What works

- Seed settlement is persisted on the order itself (`effectData.seedSettled`), in inventory lots, and in the double-entry ledger, all inside the canonical farm state - so a phase snapshot captures exactly what was spent and when (`src/farmbench/engine/scheduler/work-orders.ts:170-180`; `src/farmbench/persistence/run-store.ts#commitPhaseImpl`).
- The input-market seam persists consumed work-order ids (`inputMarketSeedConsumption`), giving a replayable exactly-once record (`src/farmbench/engine/input-market.ts:1490-1530,1571-1625`).
- Capacity is reported per phase to the agent (`get_action_capacity`, `src/farmbench/tools/registry/scheduler.ts:193-230+`) and recorded indirectly through work-order status/bindings in snapshots.
- The invariant gate checks active/reserved orders bind a machine and operator (`src/farmbench/engine/state/invariants.ts:853-860`) and that progress stays 0..100, so a half-bound active order is rejected.

## What is broken or missing

- There is no per-attempt evidence that every plant order settled exactly once and none settled early: no manifest counter of `plant orders created / bound / seed-settled / queued / cancelled`, and no assertion `seedSettled == (status active|reserved|complete)`. A year's archive shows inventories and snapshots, not a settlement ledger keyed by order.
- Because tool and scheduler both settle, the exactly-once property is guaranteed by three independent flags rather than one idempotent record; the persisted id guard is the only durable one, and it is not surfaced in the observation.
- `FB-04-02`/`FB-04-01` mean the capacity an agent saw at activation may differ from the capacity the tick applied, and no artifact records both for comparison.
- Runtime behavior for a fixed-seed year was **not re-probed** in this audit.

## How to fix

- Add a `seedSettlement` summary to the attempt manifest (per-order: units, value, tick, path `tool`|`scheduler`) and assert `settled count == bound count` at the end of a run.
- Surface `inputMarketSeedConsumption.workOrderIds` in the observation's input view so double-settle attempts are visible to the agent.
- Record the activation-time capacity snapshot in the tool response (phase, slots free/used, reserve) so a later demotion to queued is diagnosable.

## Evidence

- `src/farmbench/engine/scheduler/work-orders.ts:170-180`; `src/farmbench/persistence/run-store.ts:1178-1235`; `src/farmbench/engine/input-market.ts:1490-1530,1571-1625`; `src/farmbench/tools/registry/scheduler.ts:193-230`; `src/farmbench/engine/state/invariants.ts:853-860`.
- `lat.md/scheduler.md#Capacity`; `lat.md/simulation.md#Farm state and invariants`.
- Runtime: not re-probed.
