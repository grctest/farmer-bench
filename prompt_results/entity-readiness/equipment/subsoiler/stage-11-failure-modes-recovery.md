# Stage 11: Failure modes and recovery

Verdict: **Functional**. Refusals are coded, non-destructive and name recovery.

## Evidence matrix

| Failure | Code / source | Destructive? | Recovery |
|---|---|---|---|
| Underpowered tractor | `IMPLEMENT_INCOMPATIBLE` `src/farmbench/engine/machinery.ts:949-963`; `machine-capability.ts:870-880` | No | Bind a ≥150 hp tractor |
| No-till / policy refusal | `TILLAGE_SYSTEM_CONFLICT` `src/farmbench/tools/registry-work-orders.ts:531-541` | No | Change field system or field |
| Invalid depth/spacing | `INVALID_TILL_SETTINGS` `registry-work-orders.ts:797-830` | No order | Use 5–60 cm / 15–120 cm |
| Wet field | `FIELD_NOT_TRAFFICABLE` (field-work gate) | No order | Dry out, or `trafficOverride:true` |
| Frozen field | pause `frozen_ground` + `FROZEN_GROUND` `machinery-system.ts:300-310, 539-548, 634-645` | Order paused | Resume after thaw |
| Missing operator | activation gate; `OPERATOR_EXHAUSTED` on resume (`src/farmbench/engine/scheduler/carry-over.ts`) | No | Hire/assign or wait |
| Grounded/broken subsoiler | `MACHINE_OUT_OF_SERVICE` `machine-capability.ts:124-131, 186-197`; pause `machinery-system.ts:567-578`; structural notice `658-670` | Order paused | `repair_machine` / `schedule_maintenance` |
| Failed cold start | `COLD_START_REFUSED` `machine-capability.ts:286-300` | No | `refuel` winter diesel / thaw |
| Rejected repair | `VALIDATION_ERROR`/`NO_OPERATOR` `machinery-repair.ts:136-260` | No | Fix args or assign a hand |
| Uneconomic fuel bill | no refusal; the ledger shows the cost and the agent can stop the order (`cancel_work_order`) | Cash spent only on progressed work | Cancel / defer to a drier window |
| Failed auction | reserve not met `machinery.ts:2091`; relist fee `machinery-auction.ts:364` | Machine retained | Relist or sell elsewhere |

## Recovery integrity

- No double fuel/rip on retry: fuel/wear are charged per progressed tick; a
  refused order has no progress and settlement is order-id keyed.
- Repair retries are once-keyed (`repairCompletionKey`).
- No rejected order changes soil or mints cash: gates precede creation.
