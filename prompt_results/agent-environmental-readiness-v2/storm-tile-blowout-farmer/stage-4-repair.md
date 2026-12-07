# Stage 4 — Repair

Can the agent order repairs that restore capacity at a cost?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `repair_tile` tool (`src/farmbench/tools/registry/infrastructure.ts:969-974`) |
| Reachable | Yes | phase `M/A/E` (`infrastructure.ts:972`) |
| Executed | Yes | `invoke` checks blowout, cash, posts ledger (`infrastructure.ts:975-1055`) |
| Effective | Partial | clears blowout and restores tile condition ≥0.9 (`tile-drainage.ts:591-599`); waterway condition unchanged |
| Observable | Yes | `restoredDrainageMmPerDay`, `repairCostCents`, `boundWorkOrderId` (`infrastructure.ts:1044-1053`) |
| Settled/durable | Yes | ledger debit to `structures`, cash credit; field updated (`infrastructure.ts:990-1007`) |
| Repeatable/economical | Yes | priced at 8% of per-acre install cost (`tile-drainage.ts:559-568`) |

## Trace

- Direct tool: refuses with `NO_BLOWOUT` / `INSUFFICIENT_CASH`; on success posts a balanced
  `structures`/`cash` ledger entry and calls `repairTileBlowout` (`infrastructure.ts:983-1007`).
- Double-charge mitigation: if a live `repair_tile` work order exists, the tool marks it complete
  with `repairCostCents: 0` so the scheduled completion cannot charge again (`infrastructure.ts:1008-1032`).
- Scheduled path: `repair_tile` order completion routes `crop-operations.ts:1555-1556` →
  `applyTileRepairCompletion` (`src/farmbench/engine/crop-interventions.ts:177-209`), which charges
  only when `effectData.repairCostCents > 0`.
- `repairTileBlowout` sets `tileBlowout: false`, `outletBlocked: false`, `tileCondition: max(0.9, …)`
  (`tile-drainage.ts:591-599`).

## What works

Repair is reachable, priced and settled; capacity is restored and the agent gets a restored mm/day
readout. The bound-work-order zeroing prevents the obvious double charge.

## What is broken or missing

`applyTileBlowout` lowers `waterwayCondition` (×0.7), but `repairTileBlowout` never restores it
(`tile-drainage.ts:583-585` vs `591-599`). After a storm the waterway stays degraded permanently,
sustaining sediment loss and reducing conveyance (`waterwayConveyanceShare`, `tile-drainage.ts:361-365`).
See finding F-49-H1.

## Fix

In `repairTileBlowout`, restore `waterwayCondition` to at least its pre-blowout value (or to 1 with a
priced waterway-repair component). A minimal change is to add
`waterwayCondition: Math.max(0.9, field.waterwayCondition ?? 1)` and, if a bill is desired, extend
`tileBlowoutRepairCostCents` to include a waterway share.

## Source symbols

`src/farmbench/tools/registry/infrastructure.ts#repair_tile`,
`src/farmbench/engine/tile-drainage.ts#repairTileBlowout`,
`src/farmbench/engine/crop-interventions.ts#applyTileRepairCompletion`. Evidence class: source-verified.
