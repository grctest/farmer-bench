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

## Enhancement pass

Re-verified every finding and stage claim against the current tree; runtime was not re-probed
(no dispatcher probe is authorized). No source file in this report's scope changed behaviour
since the original pass.

- Re-verified: `dispatcher.ts:395-398` still discards the `phaseCapacity(...)` result (F04-1).
- Re-verified: activation still returns `OK` + `queuedReason: 'phase_capacity'`
  (`registry-work-order-activation.ts:1071-1079`) while the pure-capacity fallback returns
  `QUEUED` (`registry-work-orders.ts:2603-2611`); `withActivationView` reports the persisted
  `queued` status in both, so `isBoundWorkOrder` refuses seed in both (F04-2).
- Re-verified: `seedSettled` has two writers (`registry-work-order-planting.ts:1613,1640`;
  `scheduler/index.ts:1382-1385`) and two readers (`scheduler/index.ts:1330`;
  `input-market.ts:1580`); no invariant reconciles postings with the flag (F04-3).
- New: `capacityResourcesForState` grants `base.machines` (1) when the farm owns no machines
  (`capacity.ts:374-377`), contradicting the "never a phantom slot" guarantee; exposed as
  `capacity.machineSlots` (`observe-views.ts:3639`) and `get_action_capacity.machines`
  (`registry/scheduler.ts:289-291`) (NEW-01).

Grep/read queries used this pass: `capacityResourcesForState\(`, `seedSettled`,
`queuedReason`, `isBoundWorkOrder`, `truckHours|\.trucks\b|truckSlots`, `'reserved'`; reads of
`capacity.ts`, `dispatcher.ts`, `registry-work-orders.ts`,
`registry-work-order-activation.ts`, `registry-work-order-planting.ts`,
`engine/scheduler/index.ts`, `engine/scheduler/work-orders.ts`, `engine/input-market.ts`,
`engine/observe-views.ts`, `tools/registry/scheduler.ts`, `engine/effects.ts` (for the notice
path checked in the sibling reports).

Evidence-class summary: all findings and corrections above are **source-verified** with
file:line; no claim in this report is runtime-probed, committed-artifact or historical.
Counts: 3 confirmed / 0 corrected / 0 invalidated / 1 new.
