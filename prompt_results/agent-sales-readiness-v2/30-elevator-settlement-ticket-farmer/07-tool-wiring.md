# 07 — Tool wiring

**Stage question:** is `settle_elevator` exposed and settled through the dispatcher rather than returning a notice?

## Evidence class

- Source: `source-verified`
- Runtime: `runtime-probed` (`run/probe-elevator-loop.ts`, `--seed 1`)

## Live-caller chain

- `settle_elevator` is a `ToolDefinition` at order 54 in
  `logisticsToolEntries` (`src/farmbench/tools/registry/logistics.ts:1486`)
  and is re-exported through the tool registry.
- `listTools()` (`src/farmbench/tools/registry.ts:1057`) includes it.
- `invokeTool(session, 'settle_elevator', { lotId })` reaches the handler
  through the dispatcher and mutates state: it consumes the lot via
  `sellSpotLot`, posts the ledger, records buyer standing
  (`recordBuyerSale`), persists the settlement (`persistElevatorSettlement`)
  and returns `code: 'OK'`.
- It returns real state mutations, not a notice: the probe sees a new
  `state.elevator.settlements` row, a changed cash balance and a changed
  `state.reputation.counterparties.elevator` score.

The full prerequisite chain is also exposed: `schedule_delivery` → `haul_load`
→ `activate_work_order` (auto-activated when a machine is supplied) → after the
haul work order completes on a tick, the received lot `L-<orderId>-ELEV` is
settleable.

## Runtime probe (seed 1)

```
"toolWiring": {
  "settle_elevator": true, "haul_load": true, "schedule_delivery": true,
  "quote_elevator_inspection": true, "get_elevator_matrix": true
}
"haulToSettle": {
  "schedule": "OK", "haul": "OK", "haulWorkOrderId": "WO-001",
  "haulActivation": "OK", "receiptLotId": "L-WO-001-ELEV",
  "settle": "OK", "settlementCents": 342231, "cashDelta": 342231,
  "reconciles": true, "grade": "US No. 2"
}
```

On the direct (pre-hauled) path, `settle_elevator` returns `NOT_AT_ELEVATOR`
with `enablingTool: 'haul_load'` and `nextTool: 'activate_work_order'`, and
posts no cash — the gate is a code, not a notice.

A repeat call on the same lot is idempotent: the first settle returns `OK`
with `ticketId: SETTLE-L-REPLAY-0-1-L-REPLAY`, a second call with the same
`lotId` returns `ALREADY_SETTLED`, and echoing the issued `ticketId` also
returns `ALREADY_SETTLED`. No second ledger post is made.

## Verdict

**Works.** `settle_elevator` is exposed, reachable through the dispatcher, and
settles real state. It never returns a notice-only result on the lot path.

## Notes / minor gaps

- `settle_elevator` is not an exported JavaScript symbol — it is a registry
  `ToolDefinition`. That is the normal tool pattern and is not a functional
  defect (the earlier static report's "not exported" row was a false alarm).
- `settle_elevator` accepts an arbitrary `dest` string without validating it
  against the ranked buyer set: `dest: 'not-a-real-buyer'` returned `OK` and
  settled at the raw market quote (`probe-elevator.ts` `UNKNOWN_DEST`,
  cashDelta 460000). The buyer is not checked or rejected.
- `get_elevator_matrix`'s public input schema sets `additionalProperties: false`
  and only declares `lotId`, `crop`, `quantity`, `bushels`, `quantityBu`,
  `quantity_bu`, `dest`, `destination` — so the `cropId` / `productId` /
  `crop_id` names an agent is likely to try are rejected with
  `VALIDATION_ERROR` (probe `MATRIX_ARGS`).
- `settle_elevator`'s input schema fallback (`input-schema-fallbacks.ts:477`)
  recognises `enforceDelivery`; other unrecognised keys are accepted/ignored.

## Fixes

- Validate `dest` in `settle_elevator` against
  `rankHaulDestinations`/`buyer alternatives` and return
  `VALIDATION_ERROR` (with the available buyer ids) for an unknown destination.
- Widen `get_elevator_matrix`'s `inputSchema.properties` to accept the
  documented `cropId` / `productId` / `crop_id` / `quantity_bu` aliases.

