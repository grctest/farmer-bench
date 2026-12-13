# Stage 11: Failure modes and recovery

Verdict: **Functional**. Each refusal is coded, non-destructive and names a
recovery where source defines one.

## Evidence matrix

| Failure | Code / source | Destructive? | Recovery |
|---|---|---|---|
| Underpowered tractor | `IMPLEMENT_INCOMPATIBLE` `machinery.ts:949-963`; `machine-capability.ts:870-880` | No | Bind a ≥75 hp tractor |
| High wind / inversion / rainfast | `LABEL_VIOLATION` in strict mode; violation record in standard (`src/farmbench/tools/work-order-label-checks.ts`) | No chemical consumed on a strict refusal | Wait for a safe window |
| Untrafficable field | `FIELD_NOT_TRAFFICABLE` (shared field-work gate) | No order | Dry out, or `trafficOverride:true` (priced wear) |
| Missing/unlabelled chemical | `UNKNOWN_ID`/`VALIDATION_ERROR` `registry-work-orders.ts:1805-1835`; `QUEUED` + `INSUFFICIENT_INVENTORY` `1985-2005` | No consumption | `order_input` (named) |
| Expired PHI/REI/plant-back | `LABEL_VIOLATION` with blocks `registry-work-orders.ts:2030-2080` | No | Wait out the interval |
| Missing pollinator notification | Standard: violation + 10% efficacy cut (`crop-operations.ts:1063-1073`, `compliance.ts:785-813`); strict: block | Standard still books | `manage_sprayer notify` |
| Overdue calibration | `SPRAYER_UNCALIBRATED` notice; 15% over-rate `machinery-system.ts:1280-1334` | Non-blocking, consumes extra chemical | `calibrate_equipment {kind:'sprayer'}` |
| Grounded/broken sprayer | `MACHINE_OUT_OF_SERVICE` `machine-capability.ts:124-131, 186-197`; breakdown pause `machinery-system.ts:567-578` | Order paused | `repair_machine` / `schedule_maintenance` |
| Failed cold start | `COLD_START_REFUSED` `machine-capability.ts:286-300` | No | `refuel` winter diesel / thaw |
| Rejected repair | `VALIDATION_ERROR`/`NO_OPERATOR` `machinery-repair.ts:136-260` | No cash/condition change | Fix args or assign a hand |
| Failed auction | reserve not met (`auctionMeetsReserve` `machinery.ts:2091`); relist fee `machinery-auction.ts:364` | Machine retained | Relist or sell elsewhere |

## Recovery integrity

- A retry does not double-spray: chemical consumption happens once at order
  completion (`crop-operations.ts:881-925`) keyed by the order id.
- A retry does not double-repair: `repairCompletionKey`/`applyIdempotentRepair`
  (`machinery.ts:2620-2671`).
- A rejected booking creates no work order, no residue and no cash: gates run
  before `createOperationWorkOrder` and before any completion effect.
- `buildObservation` carries enabling tools on refusals (`order_input`,
  `refuel`, `repair_machine`, `manage_sprayer notify`, `calibrate_equipment`).

## Notes

- Standard-mode label cuts are deliberately recorded rather than blocking; only
  `strict`/`strictLabelMode` turns them into pre-consumption refusals.
