# Stage 11 — Failure modes and recovery

## Status

**Partially functional.** Most rejection codes are specific, non-destructive
and name an actionable next tool. The shared-elevator queue delay is advisory
only (SGT-F-01) and there is no genuine hauling fallback when both trucks are
out of service (SGT-F-02).

## Failure-mode matrix

| Failure | Entry point | Exact code | Non-destructive? | Actionable next tool | Source symbol (evidence class) |
|---|---|---|---|---|---|
| One unit breaks down while other runs | machinery Night pass | `outOfService: true`, `readyTick`, paused order | Yes — only affected machine/orders | `repair_machine`, `schedule_maintenance`, `activate_work_order` | `engine/machinery-system.ts#createMachinerySystem`, `#completeReadyRepairs` (source-verified) |
| Empty tank | `activate_work_order` / dispatch / Night | `FUEL_EMPTY` (activation/dispatch); `pauseWorkOrder` reason "tank dry" | Yes — no burn/no order progress | `refuel` | `engine/scheduler/machine-capability.ts#machineCapabilityVerdict`, `engine/machinery-system.ts` (source-verified) |
| Overweight axle / GVW | `haul_load`, activation, dispatch | `GVW_BREACH`, `PAYLOAD_EXCEEDED`, `AXLE_FROST_LIMIT` / `SPRING_FROST_AXLE_LIMIT` | Yes — rejected before order creation; no ledger | `reduce_bushels`, `reschedule`, `activate_work_order` | `engine/crop-haul.ts#haulLoadGate`, `engine/scheduler/index.ts#haulComplianceVerdict` (source-verified) |
| Out-of-exemption distance (per-truck) | `activate_work_order` / dispatch | `REGULATORY_BLOCK` with `reasons`, `distanceKm`, `exemptMiles`; caller `distanceKm` echoed in `ignoredArgs` | Yes | hire CDL driver via `manage_workforce` (or use a shorter destination) | `tools/registry-work-order-activation.ts` (source-verified) |
| Spring frost axle limit | `haul_load` / activation / dispatch | `SPRING_FROST_AXLE_LIMIT` (crop-haul) or `AXLE_FROST_LIMIT` (activation/dispatch) | Yes — no order on `haul_load` failure; activation does not post freight | `reschedule`/`reduce_bushels` | `engine/calibrated-livestock.ts#axleLimitLb`, `engine/crop-haul.ts#haulLoadGate` (source-verified) |
| Shared-elevator queue delay | `haul_load` | `queueWaitHours`/`queueIdleCents` returned; no settlement/time elapses (SGT-F-01) | Advisory only — not a real cost | `get_elevator_matrix`, choose another buyer | `tools/registry/logistics.ts#unifiedReceivingQueue` (source-verified) |
| Muddy / frozen / untrafficable approach | field work/traffic gates | `TRAFFICABILITY` work-window code; `weatherWearMultiplier` / `terrainFuelUplift` price forced work | Yes — refused or priced uplift | `manage_work_windows`, `install_tile` (where bug), wait | `engine/weather.ts`/`work-windows` + `engine/machinery.ts#weatherWearMultiplier` (source-verified) |
| Cold-start refusal | activation/dispatch | `COLD_START_REFUSED` + `enablingTool: refuel` | Yes — no bind | `refuel` with winter grade, wait for thaw | `engine/scheduler/machine-capability.ts` (source-verified) |
| Missing parts | `repair_machine` yard | `PARTS_UNAVAILABLE` (no spare-parts lot) | Yes — no mutation | `order_parts`/`manage_shop`, or dealer repair | `tools/registry/machinery-repair.ts#repair_machine` (source-verified) |
| Lien-blocked sale | `sell_machine` / list / settle | `SALE_REQUIRES_LIEN_RELEASE` + `release_lien`/`pay_off_lien` | Yes | `manage_finance` (lien release) | `engine/lender.ts#lienSaleGuard` (source-verified) |
| Leased truck sold/auctioned | sell/list/settle | `LEASED_MACHINE` | Yes | `terminate_lease` | `tools/registry/machinery.ts#sell_machine`, `machinery-auction.ts` (source-verified) |
| Truck already bound to another order | activate | `TRUCK_DOUBLE_BOOKING` (from `truckDoubleBookingRefusal`) with `boundOrderId` | Yes | `cancel_work_order`/`get_action_capacity` | `engine/scheduler/capacity.ts` (source-verified) |
| Repeated haul settlement | `applyHaulWorkOrder` | idempotent return when `hasHaulReceipt(order.id)` | Yes — no second fee/ticket | — | `engine/crop-haul.ts#applyHaulWorkOrder` (source-verified) |
| Rejected haul activation | `haul_load` | returns activation code (e.g. `MACHINE_OUT_OF_SERVICE`, `REGULATORY_BLOCK`); freight not posted and booking not consumed | Partly — the created work order remains (proposed/queued) but no grain/cash/hours move | `activate_work_order` with `activationArgs`, or `cancel_work_order` | `tools/registry/logistics.ts#haul_load` (source-verified) |

## Rollback / safety checks

- `haul_load` posts freight only **after** successful activation; a rejected
  activation returns without the ledger post and without consuming the delivery
  booking. It does leave the newly created work order in the returned state for
  the agent to activate or cancel.
- `applyHaulWorkOrder` is single-shot by received-lot id (`L-<order>-ELEV`),
  so a scheduler double-hook cannot mint a second lot, ticket or handling fee.
- Lien, lease, in-use, hygiene, herd-reference and parts gates all reject before
  mutating cash, inventory or condition.
- `assertStateInvariants` runs on post-invoke state from `dispatcher.ts` and at
  Night close, so a failure at the boundary is fail-fast rather than a harness
  crash.
- No path identified that turns a rejection into a money mint or state
  corruption.

## Findings

- **SGT-F-01 (High):** queue delay is advisory only.
- **SGT-F-02 (High):** no genuine hauling fallback when trucks are down.

## Assessment

Rejection codes are generally specific and non-destructive with enabling tools.
The two gaps above are missing consequences/fallbacks rather than safety holes.
