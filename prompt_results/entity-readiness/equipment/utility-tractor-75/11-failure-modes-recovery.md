# 11. Failure modes and recovery

## Scope

Breakdown, empty tank, grounded field, cold-start refusal, overdue calibration, missing parts, lien-blocked sale and rejected configure: is each rejection code specific, non-destructive and paired with an actionable next tool; and do rejected work orders roll back without consuming hours, cash or inventory.

## Evidence matrix

| Failure | Code(s) | Recovery path | Non-destructive | Evidence class |
|---|---|---|---|---|
| Breakdown | paused order + `MACHINE_GROUNDED`/`outOfService` | `repair_machine` → `activate_work_order` | yes (state is committed with the breakdown, but no phantom completion) | source-verified |
| Empty tank | `FUEL_EMPTY`; mid-job pause `machine refuel — tank dry` | `refuel` then `activate_work_order` | yes (no wear/engine hours on the dry tick) | source-verified |
| Grounded / frozen field | `TRAFFICABILITY` / `FROZEN_GROUND` / `LIGHTNING_WINDOW`; order paused with `frozen_ground` | wait/`get_field_status`; `trafficOverride` is priced | yes (no wear on the paused tick) | source-verified |
| Cold-start refusal | `COLD_START_REFUSED` (`enablingTool: 'refuel'`) | `refuel` with winter grade; cold-start notice maps to `refuel` | yes (binding refused before dispatch) | source-verified |
| Overdue calibration | notice `TYRES_UNCALIBRATED` / `PLANTER_UNCALIBRATED`; fuel uplift/planter stand penalty | `calibrate_equipment` | yes (notice + persisted debit) | source-verified |
| Missing parts | `PARTS_UNAVAILABLE` (yard repair) | buy/stock `spare-parts` via `order_input`/shop | yes (no parts/cash posted) | source-verified |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` (`enablingTool: 'release_lien'`) on sell/list/settle/relist | `release_lien` | yes | source-verified |
| Rejected configure | `IMPLEMENT_INCOMPATIBLE` (power/capability/mount/crop scope), `MACHINE_OUT_OF_SERVICE`, `MACHINE_LAID_UP`, `DUE_SERVICE`, `MACHINE_NOT_DELIVERED` | `configure_machine` after fixing the cause; enabling tools named | yes | source-verified |
| Rejected work order | handler returns the unchanged state; no work-order id allocated | fix input / wait | yes (state hash before = after; cash line reported) | source-verified |

## End-to-end trace

| Layer | Detail |
|---|---|
| Public tool/action | All blocking tools return `{ ok:false, code, data }`; dispatcher wraps with `cashBeforeCents`/`cashAfterCents` and `stateHashBefore` when unchanged so a refusal proves "before = after". |
| Registration / availability | Same `TOOL_REGISTRY` path; phase/state gates return `PHASE_NOT_ALLOWED` with `enablingTool: 'advance_one_day'`; three identical failing calls lock with `LIMIT_REACHED` until the next phase. |
| Handler / engine | `machineCapabilityVerdict` produces `MACHINE_OUT_OF_SERVICE`, `COLD_START_REFUSED`, `FUEL_EMPTY`, `MACHINE_LAID_UP`, `DUE_SERVICE`, `MACHINE_NOT_DELIVERED`, `IMPLEMENT_INCOMPATIBLE`, `MACHINE_IN_USE`. `workWindowGateForOrder` produces `TRAFFICABILITY`/`FROZEN_GROUND`. `machineRepairQuote`/handler produces `PARTS_UNAVAILABLE`, `INSUFFICIENT_CASH`, `ALREADY_SETTLED`. |
| Rollback semantics | Every handler returns the original `state` on rejection (no partial apply); `invokeToolCore` commits `result.state` (which is unchanged) and runs `assertStateInvariants` only on a changed state. Batch calls apply independently (no batch rollback). |
| Scheduler / Night caller | `createMachinerySystem` pauses active orders for breakdown/dry/frozen/grounded; `pauseWorkOrder` stores `pausedReason`; `machine-capability` revalidates resumes. |
| Persisted state & invariants | A rejection leaves `machinery`, `ledger`, `inventory`, `workOrders` byte-identical; a rejection that would change state is caught by the dispatcher's invariant gate and returned as `VALIDATION_ERROR / INVARIANT_VIOLATION` with no commit. |
| Observation / alert | Observation paused-order rows include the recovery tool (`repair_machine`, `refuel`, `activate_work_order`); `noticeEnablingTool` maps `FUEL_RESERVE_LOW`→`refuel`, `MACHINE_GROUNDED`→`repair_machine`, `PLANTER_UNCALIBRATED`→`calibrate_equipment`, `SALE_REQUIRES_LIEN_RELEASE`→`release_lien`, `NEEDS_RELIST`→`relist_machine_auction`, `MACHINE_DELIVERED`→`get_machinery_status`. |
| Ledger / NAV settlement | No ledger entry on any rejection; `postOnceKeyedLedgerEntry` guards replayed repairs. |
| Exact source symbol(s) | `engine/scheduler/machine-capability.ts#machineCapabilityVerdict`; `engine/scheduler/work-orders.ts#pauseWorkOrder`; `tools/registry-work-orders.ts` work-window gates; `tools/registry/machinery.ts#buy_machine`/`sell_machine`; `tools/registry/machinery-repair.ts#repair_machine`; `tools/registry/machinery-auction.ts`; `tools/registry/machinery-configure.ts`; `runner/dispatcher.ts#invokeToolCore`; `engine/observe-alerts.ts#noticeEnablingTool`. |

## Notes

- `SERVICE_DUE` and the paused-order alerts are actionable rather than dead ends: the observation row names the enabling tool and, for breakdown/refuel, also `activate_work_order`.
- Rejected configure on a `leased`/undelivered/grounded/laid-up unit names the enabling tool (`buy_machine`, `repair_machine`, `unlay_machine`, `schedule_maintenance`).
- A well-formed rejection is `ok:false` and never increments a budget or mints money; only a truly unknown tool name / malformed args consumes a round in the normal path.

## Stage status

**Fully functional** (source-verified): failure codes are specific, non-destructive and paired with recovery tools. No runtime probe.
