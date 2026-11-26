# Stage 11 — Failure modes and recovery

**Stage verdict: Partially functional.** Most rejection codes are specific and non-destructive, and retry/rebind paths exist; the uncalibrated notice does not name `calibrate_equipment`, and consumed seed is not released when an order merely queues.

## Evidence matrix

| Rejection | Code / evidence | Non-destructive? | Enabling tool |
|---|---|---|---|
| T2 gate denial | No gate exists (F5) | n/a | n/a |
| Underpowered tractor | `IMPLEMENT_INCOMPATIBLE` `engine/machinery.ts:488-496` | yes (early return) | `configure_machine` |
| Untrafficable field | `FIELD_NOT_TRAFFICABLE` `tools/registry-work-order-planting.ts:532-534` | yes | `trafficOverride` |
| Frozen field / seedbed | `FROST_RISK`, `COLD_SEEDBED_ZERO_YIELD` `:930-943,987-1003` | yes | `frostOverride` / wait |
| Empty seed supply | `requireSeedInventoryForPlantOrder` gate `:1047-1048` | yes | input order tool |
| Overdue calibration | `PLANTER_UNCALIBRATED` notice `engine/machinery-system.ts:692-701` | yes | **missing** (F11) |
| Grounded / broken | `MACHINE_OUT_OF_SERVICE` `engine/scheduler/machine-capability.ts:74-92` | yes | `repair_machine` |
| Mid-window downtime | `pauseWorkOrder(..., 'machine breakdown')` `engine/machinery-system.ts:268-275`; alert `MACHINE_BREAKDOWN` → `repair_machine` `engine/observe-alerts.ts:1499` | yes | `activate_work_order` |
| Rejected repair | `INSUFFICIENT_CASH`/`PARTS_UNAVAILABLE`/`INSUFFICIENT_SKILL` `tools/registry/machinery-repair.ts:98-133,180-190` | yes | `manage_shop` |
| Failed auction | `auctionMeetsReserve` `engine/machinery.ts:1251-1265`, relist fee `:1115` | yes | `auction_machine` |
| Queued order seed | `consumeSeedInventoryForPlantOrder` before `maybeActivateCropWorkOrder` `tools/registry-work-order-planting.ts:1049-1061` | **no** (F8) |

## Full trace

- **Public tool / action + exact schema:** `plant_field`, `configure_machine`, `repair_machine`, `calibrate_equipment`, `activate_work_order`, `lay_up_machine`, `auction_machine`; generated schemas in `tools/input-schema-fallbacks.json`.
- **Registration / availability predicate:** `TOOL_REGISTRY` `tools/registry.ts:380-441`; `availableToolsForState` `:498-517`; phase-lock rejections report `lockedUntilPhase` (`lat.md/tools.md:24`).
- **Handler:** each rejection above returns before mutation; `maybeActivateCropWorkOrder` `:1059-1067` with `requireRunnable: true` can queue.
- **Engine mutation:** rejected orders return original `state`; queued orders retain consumed seed (F8).
- **Scheduler / Night caller:** `autoResumeDecision` `engine/scheduler/carry-over.ts` (`lat.md/scheduler.md:41`); `completeReadyRepairs` `engine/machinery-system.ts:155`.
- **Persisted state + invariants:** paused order reasons and resume conditions validated `engine/state/invariants.ts`; ledger balance `engine/ledger.ts`.
- **Observation / alert:** `buildObservation` `engine/observe.ts#buildObservation` publishes notices, deadlines and `paused_operator` recovery; `noticeEnablingTool` `engine/observe-alerts.ts:1550-1556`.
- **Ledger / NAV settlement:** no cash/stand on rejected paths; successful retry posts once (idempotency `runner/dispatcher.ts#idempotencyKey:775`).
- **Exact source symbols:** `tools/registry-work-order-planting.ts#createPlantingWorkOrder:385`; `engine/machinery.ts#checkMachineConfigure:463`, `#auctionMeetsReserve:1251`; `engine/observe-alerts.ts#noticeEnablingTool:1550`; `runner/dispatcher.ts#invokeTool:798`.
- **Evidence class:** source-verified; no runtime probe of rejection envelopes.
