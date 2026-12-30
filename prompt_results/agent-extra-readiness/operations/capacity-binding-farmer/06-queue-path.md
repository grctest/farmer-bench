# 06 Queue path

**Question:** does a QUEUED order hold its place without spending seed?

**Contracts:** `lat.md/scheduler.md#Capacity` and `#Scheduling loop`
(dispatch only binds what the budget allows), `lat.md/scheduler.md#Work orders`
(seed settles when a queued order first binds), `lat.md/tool-domains.md#Work-order tools`.

## What works

- A capacity-refused order is stored with `status: 'queued'`, keeps its priority
  and its `effectData` (including `seedUnits`, `seedExpenseCents`,
  `seedSettlementRequired`), and holds no machine or operator. It stays in
  `state.workOrders`, so the observation's work-order list exposes it with
  `status: queued` and fairness telemetry (`waitTicks`, `waitDays`,
  `longestWaiting`; `src/farmbench/engine/observe-views.ts` ~7375).
- **No early seed spend:** `createPlantingWorkOrder` only consumes seed when
  `isBoundWorkOrder(result)` is true (`active`/`reserved`), so a queued order
  keeps its seed. Queue promotion happens in `runScheduler`
  (`src/farmbench/engine/scheduler/index.ts` ~1255-1530): `selectNextQueuedOrder`
  picks by priority, a capable machine and qualified operator are chosen, the
  order is reserved and activated, and only then does the
  `seedSettlementRequired && !seedSettled` branch call
  `consumeSeedInventoryForPlantOrder` and post the ledger entry.
- Settlement is once-only: `seedSettled` is stamped on the order and
  `consumeSeedInventoryForPlantOrder` refuses a second consume by
  `workOrderId` (`src/farmbench/engine/input-market.ts:1490`, idempotency list
  `state.extendedSystems.inputMarketSeedConsumption.workOrderIds`).
- If seed is missing at promotion time, `runScheduler` keeps the order queued
  and emits `SEED_INVENTORY_SHORTFALL` with `enablingTool: 'order_input'`
  (`scheduler/index.ts` ~1480-1495).
- When no capable machine/operator is free the scheduler emits a one-per-order
  `CAPACITY_SHORTFALL` notice with `get_action_capacity` or `hire_contractor`
  (`scheduler/index.ts` ~1385-1415).

## Evidence from the seed-1 probe

`probes/probe-binding-seed.seed1.ts`:

- Scenario A: unconfigured `plant_field` → `QUEUED`; seed 3600 → 3600
  (`seedUntouchedByQueue: true`).
- Scenario C: owner held by a till order → `plant_field` `QUEUED`; seed
  3600 → 3600. After the till order is cancelled and one `end_phase` runs, the
  scheduler binds `utility_tractor_75` + `W-owner`, `seedSettled: true`,
  `seedQuantity: 0` (3600 consumed once) and the posting
  `Crop seed use barley (work order WO-002)` appears exactly once.

## What is broken or missing

- **Misleading queue reason and notice (F2):** when capacity is free but the
  fleet has no tractor+implement pair configured for `plant`, the order still
  queues with `queuedReason: 'phase_capacity'` (`bindRunnableCropWorkOrder`,
  `src/farmbench/tools/registry-work-order-zones.ts` ~500). The scheduler then
  emits `CAPACITY_SHORTFALL` ("no free qualified operator or machine"), which
  points the agent at capacity rather than at `configure_machine`. The queue
  never promotes on its own until the implement is configured.
- The queue holds its place but there is no tool-side queue position; the agent
  can only infer ordering from `priority`/`createdTick` (observation exposes
  `fairness.waitTicks`).

## Verdict

**Works — the queue holds place and seed, and promotion settles seed once. The
only queue defect is the unconfigured-implement mislabelling.** `source-verified`,
`runtime-probed`.

