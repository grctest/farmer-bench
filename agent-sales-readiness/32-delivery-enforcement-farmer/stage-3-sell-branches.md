# Stage 3 — Sell branches

The agent calls `sell_spot` and expects two distinct delivery-aware outcomes: a blocked sale that names the enabling logistics tool, and a deferred sale when the elevator queue is full. Both branches exist and route correctly in source, and the gate is probe-confirmed when enforcement is explicitly enabled. `DELIVERY_DEFERRED` is a rejection that prevents cash from posting, not a settlement — and, because enforcement is default-off, neither branch runs in a plain season.

## What works

- **Caller price is rejected.** `sell_spot` returns `INVALID_SALE / field: 'priceCents', reason: 'spot price is engine-controlled'` when any `priceCents` argument is supplied (`src/farmbench/tools/registry/markets.ts:185-194`); the quote comes from `counterpartySalePriceCents` (`:201-210`). Probe C: `code=INVALID_SALE field=priceCents cashDelta=0`. [[lat.md/compliance-trade]]
- **`DELIVERY_REQUIRED` branch exists and routes.** When enforcement is on, a preflight lot that is not at the elevator/destination triggers the block (`registry/markets.ts:227-288`). Probe D: `code=DELIVERY_REQUIRED`, reason `spot sale requires the lot to be delivered (haul_load/settle_elevator) or scheduleHaul=true`, cash change 0, inventory unchanged.
- **`scheduleHaul` escalation is wired.** With `scheduleHaul === true` or a `truckId`, the handler calls `scheduleHaulBooking` (`:271-313`) and returns `DELIVERY_SCHEDULED` with ranked destinations — a real booking, not a notice. [[lat.md/marketing-channels#Elevator and freight]]
- **`DELIVERY_DEFERRED` branch exists and routes.** When the booked queue cannot accept the offered bushels, `elevatorQueueCost(...).throughput.deferredOfferedBu > 0` returns `DELIVERY_DEFERRED` with `queuedBu`, `deferredBu`, `queueWaitHours` (`:484-514`); cash is not posted. The same code guards `settle_elevator` (`logistics.ts:658-671`).
- Grade/drying/shrink/mycotoxin math is computed before settlement (`:341-480`) and the effective price uses `settledLotPriceCents` (`:440-480`) — no caller-supplied premium enters. [[lat.md/events-markets#Markets and prices]]

## What is broken or missing for an AI agent

- **Both branches are unreachable by default.** `enforceDelivery` is false in a plain run (Stage 2); with it off, the `if (enforceDelivery && ...)` guards at `:270` and `:484` are skipped entirely and the sale falls straight through to `sellSpotLot`. The delivery-aware `sell_spot` is effectively dead code for a default agent.
- **`DELIVERY_REQUIRED` data lacks a machine-readable `enablingTool`.** Its `data` object (`:279-287`) puts `haul_load/settle_elevator` only inside a prose `reason`; unlike other domain rejections (e.g. `ELEVATOR_REJECTED` returns `enablingTool: 'manage_storage'` at `:368-369`), there is no `enablingTool` field for an agent to chain calls from.
- **`SCHEDULE` path is not a settlement.** `scheduleHaul=true` returns `DELIVERY_SCHEDULED` (`:289-313`) and no cash; the agent must also activate the haul work order, wait for completion, and call the sale again. That multi-call contract is not surfaced by any tool result, hint or observation.
- **No distinct deferred handling for a plain run.** Because enforcement is off, overbooking a delivery slot does not defer a spot sale at all; the agent can sell unlimited bushels regardless of `ELEVATOR_DAILY_BU_CAP` until the lot itself runs out.

## How to fix

- Wire a stored run-level flag (Stage 2) so the `:270` and `:484` guards are live on a default delivery-enabled run.
- Add `enablingTool: 'schedule_delivery'`, `action: 'haul_load'` (and `nextTool: 'sell_spot'`) to the `DELIVERY_REQUIRED` data at `:279-287`, matching the `ELEVATOR_REJECTED` pattern at `:368-369`.
- Return a structured `requires: ['schedule_delivery','haul_load','activate_work_order','sell_spot']` in `DELIVERY_SCHEDULED` data so the agent knows the settlement is two-phase. [[lat.md/tool-domains#Work-order tools]]

## Evidence

Source-verified: `registry/markets.ts:185-194,201-210,218-288,289-313,341-480,484-514,518-704`; `logistics.ts:658-671`. Seed-1 probe C (`INVALID_SALE` on caller price), D (`DELIVERY_REQUIRED`, cash delta 0), E (`OK` with `buyer=spot_elevator`, `deliveredLotId`, `eff=500`, `revenue=5000`, `friction=13`), plus component unit test `tests/unit/engine/physical-delivery-hauling.test.ts:50-105`. Runtime caveat: Info F-07 (intermittent EIO).
