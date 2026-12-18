# Stage 11 — Failure modes and recovery

**Verdict: Fully functional** for the modelled failure modes. One guard gap (GH-03, High) lets an unowned header be bound on activation; the wrong-crop configure path is guarded.

## Evidence matrix

| Failure | Rejection code / guard | Recovery | Evidence class | Source |
|---|---|---|---|---|
| Wrong header on small grain | `IMPLEMENT_INCOMPATIBLE` at order creation; acknowledged mismatch → 18% loss | remount correct header / `configure_machine` | source-verified | `registry-work-order-harvest.ts#419/#481`; `harvest.ts#headerMismatchOutcome` |
| Header on non-combine | `IMPLEMENT_INCOMPATIBLE` ('header requires combine mount') | configure on a combine | source-verified | `machinery.ts#checkMachineConfigure` 943–954 |
| Missed switch window | project order + `activate_work_order` with enabling tool; overdue cancel 21 d | re-schedule / activate | source-verified | `registry-work-orders.ts#withActivationView`; `carry-over.ts` |
| Rock ingestion / breakdown | `outOfService` + `readyTick`, notice names `repair_machine` | `repair_machine` | source-verified | `harvest.ts#rockIngestionOutcome`/`applyHarvestDowntime`; `machinery-system.ts#476–509` |
| Storm-damaged lay-up | `MACHINE_STORM_DAMAGE` notice; condition/NAV write-down | `lay_up_machine` / `repair_machine` | source-verified | `infrastructure-assets.ts#applyMachineStormDamage` |
| Sale of already-sold header | `UNKNOWN_MACHINE` (removed from fleet) | re-list owned header | source-verified | `sell_machine` 1475; `sellMachine` 1580 |
| Grounded header bound to work | `MACHINE_OUT_OF_SERVICE` (grounded_until_serviced), work rate 0 | `repair_machine` | source-verified | `resolveFleetBinding` 103–115; `machineWorkRateFactor` |
| Lost lot credited twice | `hasCombineLossApplied` / lot-id idempotency | n/a (prevented) | source-verified | `harvest.ts#hasCombineLossApplied`, `machinery-system.ts#1570` |
| **Unowned/undelivered header bound on activation** | no ownership check in activation headerArg block | `buy_machine` | source-verified — **GH-03** | `registry-work-order-activation.ts#1288–1418`, stamp 1141–1151 |

## Complete trace

- **Exposed:** `configure_machine`, `activate_work_order`, `repair_machine`, `lay_up_machine`, `sell_machine`, `get_notices`/`get_work_orders`.
- **Reachable:** all refusals return specific codes with `enablingTool`; dispatcher `assertStateInvariants` runs post-invoke (`dispatcher.ts#1620`), so a rejected call's rollback is validated.
- **Executed:** guards are in handlers and `machineCapabilityVerdict`/`resolveFleetBinding`, not notices alone; `REPAIR_ALREADY_PENDING` and once-keys prevent duplicate money/condition writes.
- **Effective:** rejected work order leaves cash/inventory unchanged (atomic invoke, `BIN_FULL` requeue leaves stand intact); grounded units have zero work rate.
- **Observable:** alerts/notices name specific enabling tools; `crewHint`/`pendingInputs` disclose prerequisites.
- **Settled / durable:** invariants at effect/tick boundaries and post-invoke (Resolved since prior audit).
- **Economical:** guard paths fail safely by source; no runtime probe.

Findings: GH-03 (High).
