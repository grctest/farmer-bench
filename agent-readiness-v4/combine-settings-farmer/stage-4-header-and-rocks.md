# Stage 4 — Header and rocks

Header mismatch loss and rock avoidance must behave as priced mechanics, not pure gates.

## Intended behavior

`lat.md/crop-operations#Harvest losses and field history` describes an 18% header-mismatch field loss, rock ingestion damage/downtime and a rock trap.

## What works now (source-verified)

- **Post-v3 partial improvements:** `stoneLoad` is now exposed on `get_field_status` (`observability.ts:192`), and `effectData.rockTrapEngaged` / `machine.rockTrap.engaged` are now read at harvest (`src/farmbench/engine/crop-completion.ts:997`) and validated on the order seam (`scheduler/work-orders.ts:136`, `state/invariants-foundation.ts:792-793`).

## What is broken or missing now

- **N-01:** `headerMismatchOutcome` still only produces numbers inside `IMPLEMENT_INCOMPATIBLE` at `src/farmbench/tools/registry-work-order-activation.ts:647`; no loss settles (grep-verified).
- **N-02 residual:** no tool sets the trap flag (grep in `src/farmbench/tools` found none); `rockOutcome.downtimeDays` is still only reported (`crop-completion.ts:1172-1173`); damage is still gated on `STONE_SENSITIVE_CROPS` (`:1269`).

## Exact fixes

1. Implement the documented mismatch loss in `applyHarvestCompletion` (or delete the dead pricing and correct the docs).
2. Add a trap action/argument, apply downtime to machine readiness, and post damage for all crops.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
