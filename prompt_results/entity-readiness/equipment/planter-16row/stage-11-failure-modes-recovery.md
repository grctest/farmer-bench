# Stage 11: Failure modes and recovery

Verdict: **Functional**. Each refusal is coded, non-destructive and names a
recovery path where source defines one.

## Evidence matrix

| Failure | Code / source | Destructive? | Recovery |
|---|---|---|---|
| T2 gating denial | `TIER_NOT_QUALIFIED` `src/farmbench/tools/registry/machinery.ts:870-882, 1711` | No state change | `manage_workforce` certify `equipment_training` (data names it) |
| Underpowered tractor | `IMPLEMENT_INCOMPATIBLE` `machinery.ts:949-963`; `machine-capability.ts:870-880` | No | Bind a ≥150 hp tractor (`configure_machine`) |
| Untrafficable field | `FIELD_NOT_TRAFFICABLE` `src/farmbench/tools/registry-work-order-planting.ts:834-842` | No order created | Wait for drying or `trafficOverride:true` (priced wear) |
| Frozen field mid-order | pause `frozen_ground` + `FROZEN_GROUND` notice `machinery-system.ts:300-310, 539-548, 634-645` | Order paused, state kept | Resume after thaw |
| Cold start refused | `COLD_START_REFUSED` `machine-capability.ts:286-300` | No | `refuel` winter diesel or thaw |
| Empty seed | `SEED_INVENTORY_SHORTFALL` `scheduler/index.ts:1436-1445` | Order stays queued | `order_input` (named) |
| Overdue calibration | `PLANTER_UNCALIBRATED` notice `machinery-system.ts:1336-1349` | Non-blocking; stand penalty | `calibrate_equipment {kind:'planter'}` |
| Grounded / broken planter | `MACHINE_OUT_OF_SERVICE` `machine-capability.ts:124-131, 186-197`; breakdown pause `machinery-system.ts:567-578` | Order paused | `repair_machine` / `schedule_maintenance` |
| Mid-window downtime | `outOfService` + `readyTick` `machinery-system.ts:500-517`; capacity loss | Acres unplanted, no stand for them | Repair, resume; window may close (`autoResumeDecision`) |
| Failed cold start | `COLD_START_REFUSED` + `coldStartRiskPct`; `FUEL_GELLING_RISK` `machinery-system.ts:2291-2341` | No | Refuel/thaw |
| Rejected repair | `VALIDATION_ERROR` / `UNKNOWN_MACHINE` / `NO_OPERATOR` `machinery-repair.ts:136-260` | No cash/condition change | Fix args or hire/assign a hand |
| Failed auction | reserve not met (`auctionMeetsReserve` `machinery.ts:2091`); relist fee `machinery-auction.ts:364` | Machine retained; flat fee only on relist | Relist or sell elsewhere |
| Laid-up planter | `MACHINE_LAID_UP` `machine-capability.ts:181-198` | No | `unlay_machine` / `draw_machine_from_layup` |

## Recovery integrity

- Retrying a plant order does not double-charge seed: seed is consumed once at
  first activation and the order carries `seedSettled` (`scheduler/index.ts:1419-1448`).
- Retrying a repair cannot double-post: `repairCompletionKey`/`applyIdempotentRepair`
  (`src/farmbench/engine/machinery.ts:2620-2671`).
- A rejected order creates no stand and no cash: the gates run before the
  completion handlers and the dispatcher commits only returned state.
- `buildObservation` carries enabling tools on machinery notices (for example
  `repair_machine` on `IMPLEMENT_STRUCTURAL_BREAK`, `unlay_machine` on the
  capability refusal), so the next tool is disclosed.

## Notes

- The overdue-calibration path is deliberately non-blocking: it penalises the
  stand rather than refusing the pass. That is a design choice, not a missing
  gate, but it means an agent can plant badly if it ignores the notice.
