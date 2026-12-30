# Stage 4 — Work-order binding

`MACHINE_IN_USE`: does a bound machine block sale explicitly, or only warn?

## Code path

- `sell_machine` (`src/farmbench/tools/registry/machinery.ts:1562`) checks
  `boundMachineIds(state.workOrders).includes(machineId)` **before** any ledger
  write and returns `{ code: 'MACHINE_IN_USE', data: { machineId,
  workOrderIds, enablingTool: 'cancel_work_order' } }`.
- `boundMachineIds` (`src/farmbench/engine/scheduler/work-orders.ts:1834`)
  filters `orderHoldsMachine` (`work-orders.ts:1814`), which counts
  `order.machineId !== null` and status in `RESOURCE_HOLDING_STATUSES`
  (active / reserved / paused).
- The same `MACHINE_IN_USE` guard exists in `cancel_machine_order`
  (`registry/machinery.ts:1375`) and in all auction list/settle/relist paths
  (`src/farmbench/tools/registry/machinery-auction.ts:132,301,617`).
- Additional non-work-order binds return `MACHINE_IN_USE` for herd references:
  `herdsReferencingMachine` (`machinery.ts:2013`) — a tank/parlor machine bound
  to a herd is blocked with `enablingTool: 'manage_dairy'`.
- Leased machines return `LEASED_MACHINE` (`enablingTool: 'terminate_lease'`),
  pledged collateral returns `SALE_REQUIRES_LIEN_RELEASE`, and a dirty sprayer
  returns `PRECONDITION_FAILED` (`enablingTool: 'manage_sprayer clean'`).

## Probe (`--seed 1`, fixed)

Reserved a `till` work order on `utility_tractor_75` via `reserveWorkOrder`
(with valid operator `W-owner`) and invoked `sell_machine`:

```json
{"code":"MACHINE_IN_USE","data":{"machineId":"utility_tractor_75",
 "workOrderIds":["WO-MACHINE-SALE"],"enablingTool":"cancel_work_order"}}
```

No cash, ledger or machine state changed.

Note: the existing dispatcher test
`tests/unit/runner/tool-dispatcher-continued.test.ts:559`
("prices machine purchases and sales from the catalog, not caller values")
currently fails with `VALIDATION_ERROR` before reaching this guard because the
fixture binds operator `W-001`, which is not present on seed
`machine-price-exploit` (`invariants.ts:1055-1062`, only `W-owner` or an
employed worker is valid). This is a test-fixture defect, not a guard defect.

## Verdict

**Pass.** `MACHINE_IN_USE` is a hard, explicit block driven by live work-order
state, not a warning. Evidence: `runtime-probed` (seed 1) + `source-verified`.

