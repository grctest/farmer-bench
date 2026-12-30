# 12. Failure modes and recovery

## Scope

Every guard for this harvester: lead not cleared, wrong crop, full storage, mud/frost/stones, unqualified operator, dry tank, grounded/overdue service, cold start, rejected quote/sale. Verify specificity, non-destructiveness, an actionable enabling tool, and that no path mints cash, duplicates the asset, half-applies a lift or strands a queued order.

## Failure-mode matrix

| Guard | Refusal code / source | Enabling tool disclosed | Non-destructive | Evidence |
|---|---|---|---|---|
| Lead not cleared | `MACHINE_NOT_DELIVERED` (`machine-capability.ts` 260) | delivery date reported | Yes (no mutation) | source-verified |
| New order after planting window | `LEAD_TIME_AFTER_PLANTING_WINDOW` (`registry/machinery.ts` 536) | `buy_machine` / `used:true` | Yes | source-verified (HARV-03) |
| Lead past year horizon | `LEAD_TIME_EXCEEDS_HORIZON` (1020) | `buy_machine` | Yes | source-verified |
| Wrong crop scope | `CROP_SCOPE_MISMATCH` (machine-capability ~585); `IMPLEMENT_INCOMPATIBLE` at order creation (360) | `configure_machine` | Yes | source-verified |
| 150 hp shortfall | `IMPLEMENT_INCOMPATIBLE` (`checkMachineConfigure` 964; machine-capability 830) | `configure_machine` | Yes | source-verified |
| Full storage | **no lift-level guard**; `store_root_crop` → `CAPACITY_EXCEEDED` (`storage.ts` 3290) | `build_root_storage` | Lift already applied before refusal | source-verified (HARV-02) |
| Mud / untrafficable | `FIELD_NOT_TRAFFICABLE` (harvest order ~257); forced `trafficOverride` prices ×1.5 wear +10 % fuel | `get_field_status` | Yes | source-verified |
| Frozen ground mid-order | paused `frozen_ground` + `FROZEN_GROUND` notice (`machinery-system.ts` 680) | `get_field_status` | Yes (order paused, not lost) | source-verified |
| Frost | `FROST_RISK` (`harvest-gates.ts` 199) | `harvest_field` with `frostOverride` | Yes | source-verified |
| Stones | alert + stone dockage + seeded stone damage; `IMPLEMENT` not refused | `stone_pick` (alert), `repair_machine` | Dockage/damage post at settlement | source-verified |
| Unqualified operator | `NO_OPERATOR` / `OPERATOR_EXHAUSTED` / `OPERATOR_BUSY` (`registry-work-order-activation.ts` 229–386, 1152) | `manage_workforce`, `rest_worker`, `hire_worker` | Yes | source-verified |
| Dry tank | `FUEL_EMPTY` (`machine-capability.ts` 310) and pause `'machine refuel — tank dry'` (640) | `refuel` | Yes | source-verified |
| Grounded (<40) | `MACHINE_OUT_OF_SERVICE` (machine-capability 211); order pause `MACHINE_GROUNDED` | `repair_machine` / `schedule_maintenance` | Yes | source-verified |
| Overdue service | `DUE_SERVICE` (274) | `schedule_maintenance` | Yes | source-verified |
| Cold start | `COLD_START_REFUSED` (machine-capability ~285) only for tanked units | `refuel` (winter diesel) | Yes | source-verified |
| Laid up | `MACHINE_LAID_UP` (201) | `unlay_machine` | Yes | source-verified |
| Rejected repair quote | validation/skill/parts/cash refusals before ledger | context-specific | Yes | source-verified |
| Rejected sale/auction | `sell_machine` `MACHINE_IN_USE` / leased barred; auction reserve `auctionMeetsReserve` | `cancel_work_order`, `relist` | Yes | source-verified |
| Duplicate asset / forged id | `DUPLICATE_EQUIPMENT` / `machineId` echoed in `ignoredArgs` | `sell_machine` | Yes | source-verified |
| Replay double-post | once-keyed ledger (`repairLedgerOnceKey`, `hasLedgerOnceKey`) → `ALREADY_SETTLED` | — | Yes | source-verified |
| Invariants after rejection | `assertStateInvariants` on post-invoke state (`dispatcher.ts` 1660); `assertSummaryInvariants` every tick (`tick.ts` 122) | — | — | source-verified |

## Recovery-path notes

- A queued harvest order is not stranded: `activate_work_order` rebinds and re-validates; `resume_work_order` re-checks operator/weather gates (`scheduler/carry-over.ts`).
- A paused order carries `pausedReason`, `pausedDay`, `pausedYearIndex`; `AUTO_CANCEL_PAUSED_DAYS = 21`, `MACHINE_HOLD_DAYS = 5`.
- Every refusal observed returns the input state unchanged (handlers build the return before any write; ledger once-keys guard replays).
- No path found that mints cash or duplicates the asset: prices are engine-derived (`ignoredArgs` echo caller price keys), ids come from `nextMachineId`/`allocateWorkOrderId`.

## Verdict

**Partially functional**. The guard/recovery surface is broad, specific and non-destructive, with one structural gap: a full root store does not block lifting, so the failure is discovered only after the lot exists (HARV-02). All other checked guards fail closed with an actionable next tool.
