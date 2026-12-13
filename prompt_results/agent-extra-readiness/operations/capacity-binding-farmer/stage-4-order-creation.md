# Stage 4 - Order creation

Does `createPlantingWorkOrder` register intent without consuming seed?

## What works

- `createPlantingWorkOrder` (`src/farmbench/tools/registry-work-order-planting.ts:607+`) validates the field/crop, refuses unsupported states, computes seed rate, population factor, seedbed quality and seed cost, and builds the planting effect with the settlement terms: `seedSettlementRequired`, `seedInventoryRequired`, `seedExpenseCents`, `seedFrostGated`, lot/variety identity (`:1440-1530`; zoned path `:2020-2110`).
- No seed leaves inventory at creation. The only seed reads are gates: `requireSeedInventoryForPlantOrder` is a pure check (`src/farmbench/engine/input-market.ts:1418-1478`), and the actual consumption happens after a bound activation (`registry-work-order-planting.ts:1600-1625`). The order is minted `proposed` by `createWorkOrder` (`src/farmbench/engine/scheduler/work-orders.ts:636`).
- The creation gate fails with an actionable enabling tool (`enablingTool: 'order_input'`) when seed is short (`input-market.ts:1466-1469`), so an agent is told what to do instead of silently queueing an unplantable order.
- Zoned planting carries the same terms and a zone gate for approved seed SKUs (`registry-work-order-planting.ts:2040-2110`).

## What is broken or missing

- Creation refuses when seed inventory is short (catalog present). That is a deliberate pref-light, but it means the documented "a seed shortage leaves the order queued and reports `order_input`" recovery (`lat.md/scheduler.md#Work orders`) applies only to orders already in the queue whose seed was consumed by an earlier order - an agent cannot queue first and buy seed later. This is a workflow limitation rather than an early-spend bug (the prompt's lens is early spend, which is absent).
- The seed expense is estimated at creation (`provisionalCropSeedCostCents`, `:2008-2019`) but the settled value can differ when real seed lots are consumed (`stateSeedConsumption.valueCents` wins, `:530-533`); the order's `seedExpenseCents` field is not updated to the settled value, only `seedSettled` is set. Evidence readers can therefore see a stale planned cost on a settled order.

## How to fix

- Record the settled seed cost on the effect (`seedSettledCents`) when marking `seedSettled`, so the order and the ledger agree.
- Optionally allow queue-first planting (create with a `seedPending` flag) and let the scheduler hold it until seed arrives, matching the documented recovery.

## Evidence

- `src/farmbench/tools/registry-work-order-planting.ts:607-1530,1600-1625,2008-2110`; `src/farmbench/engine/input-market.ts:1418-1478`; `src/farmbench/engine/scheduler/work-orders.ts:636`.
- `lat.md/scheduler.md#Work orders`; `lat.md/tool-domains.md#Work-order tools`.
- Runtime: not re-probed.
