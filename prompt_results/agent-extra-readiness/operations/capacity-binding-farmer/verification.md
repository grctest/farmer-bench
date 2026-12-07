# Verification: capacity binding

## What verified

- `capacityResourcesForState` derives crew/machines/trucks from live state
  (`src/farmbench/engine/scheduler/capacity.ts:326-389`) with many live callers
  (`scheduler/index.ts:684,2089`, `registry-work-order-activation.ts:154,1029`,
  `dispatcher.ts:395,1440`).
- `phaseCapacity` (`capacity.ts:432`) is enforced at activation
  (`registry-work-order-activation.ts:1027-1080`).
- `maybeActivateCropWorkOrder` (`registry-work-orders.ts:2614`) binds or queues.
- `createPlantingWorkOrder` (`registry-work-order-planting.ts:577`) consumes seed only when
  `isBoundWorkOrder` (`1565-1583`).
- Scheduler promotion settlement is guarded by `seedSettled`
  (`scheduler/index.ts:1327-1386`).

## What did not verify

- No fixed-seed 365-day run was executed (not authorized); runtime not re-probed.
- No ledger reconciliation between seed postings and `seedSettled` orders exists (F04-3).

## Search queries used

- `grep capacityResourcesForState|phaseCapacity|maybeActivateCropWorkOrder|createPlantingWorkOrder`
  over `src/farmbench` (62 hits).
- `grep seedSettled` over `src/farmbench` (5 hits).
- Reads of `capacity.ts`, `registry-work-orders.ts`, `registry-work-order-activation.ts`,
  `registry-work-order-planting.ts`, `scheduler/index.ts`, `dispatcher.ts`.

## Evidence summary

| Claim | Class |
|---|---|
| Real slot derivation | source-verified |
| Phase limit enforced | source-verified |
| Creation seed-neutral | source-verified |
| Queued holds seed | source-verified |
| Bound settles once | source-verified |
| Full-year bind/queue counts | not verified (needs authorized probe) |

## Fixed setup

Seed 42, ruleset `realism_v1`, opening scenario "standard diversified farm", horizon 365 days.
