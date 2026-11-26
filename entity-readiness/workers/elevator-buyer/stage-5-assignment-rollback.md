# Stage 5 — Task assignment, review and delegation (sale/commit authority)

Scope: validate lot/slot/counterparty before mutating inventory and cash; `ORG_OWNER_ID`; rollback on rejected delivery; alias normalization; no caller price/grade override.

## Evidence matrix

| Item | Evidence (source-verified) |
|---|---|
| Public tool / action / schema | `haul_load`, `schedule_delivery`, `settle_elevator` (logistics, `M/A/E`); `activate_work_order` (scheduler). Generated schemas expose `lotId`/`lot_id`, `fieldId`/`field_id`, `bushels`, `deliveryDay`, `dest`, `id`, `machineId`, `operatorId`. |
| Registration / availability | `logisticsToolEntries` (`logistics.ts:615-852,853-932,933-1496`); `schedulerToolEntries`; no duplicate names (`registry.ts:432-441`). |
| Handler | `haul_load` validates field (`UNKNOWN_FIELD`), lot/unit (`UNKNOWN_LOT`, `VALIDATION_ERROR`), quantity ≤ lot (`INSUFFICIENT_INVENTORY`), same-day booking (`SLOT_REQUIRED`) and cash ≥ freight (`INSUFFICIENT_FUNDS`) **before** any ledger write (`logistics.ts:626-753`). `settle_elevator` checks `UNKNOWN_LOT`, `lienSaleGuard`, `NOT_AT_ELEVATOR`, `buyerStandingBlock`, price>0, and `DELIVERY_DEFERRED` before `sellSpotLot` (`logistics.ts:962-1080`). |
| Engine mutation | `createOperationWorkOrder` + `activateOperationWorkOrder` bind a machine/operator or return `QUEUED` with `enablingTool:'activate_work_order'` (`logistics.ts:742-787, 828-831`); `applyHaulWorkOrder` moves the lot into elevator storage and posts handling (`crop-haul.ts:24-109`). Rejection branches return the unchanged `state` object. |
| Scheduler / Night caller | `runScheduler` (`scheduler/index.ts:369`) advances haul work orders; `applyCropWorkOrderCompletion` (`crop-completion.ts:1397,1453`) calls `applyHaulWorkOrder`. |
| Persisted state + invariants | `state.scheduled`, `state.workOrders`, `state.inventory`, `state.ledger`, `state.elevator.tickets`; `assertStateInvariants` (`invariants.ts:89`). `ORG_OWNER_ID='W-owner'` governs delegation/supervision (`delegation.ts:29,475`), not sale authority — sale tools do not call it (working-capacity contract, prompt §5). |
| Observation / alert | `NOT_AT_ELEVATOR` reason names `haul_load`; `SLOT_REQUIRED` reason names `schedule_delivery` (`logistics.ts:693-700,980-989`); activation result carries `enablingTool:'activate_work_order'`. Work-order observation alerts in `observe-views.ts`. |
| Ledger / NAV settlement | No cash on rejected paths; freight posts only after successful validation (`logistics.ts:788-804`); settlement posts in `sellSpotLot` (`:1306-1317`). |
| Exact source symbols | `logistics.ts#haul_load` (620), `#settle_elevator` (936), `#scheduleHaulBooking` (418); `dispatcher.ts#invokeTool` (798), validation (1169), normalization (1387); `registry-types.ts#normalizeToolArgKeys` (276), `#TOOL_ARG_ALIASES` (206); `delegation.ts#ORG_OWNER_ID` (29); `crop-haul.ts#applyHaulWorkOrder` (24). |
| Evidence class | source-verified; no runtime probe. |

## Full trace

`TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` (interactive phases only) → dispatcher `validateToolArgs` (`:1169`) and `normalizeToolArgKeys` (`:1387`, snake_case→camelCase aliases at `registry-types.ts:206-290`) → `invokeTool` → handler validates field/lot/quantity/booking/lien/standing/queue **before** any state object is replaced → real handler mutates `state.scheduled`, `state.workOrders`, `state.inventory` and `state.ledger` → scheduler advances the haul work order → `applyHaulWorkOrder` moves graded grain into elevator storage and posts handling → observation surfaces work-order/activation alerts → `sellSpotLot`/ledger post cash → `scoreFarmRun` reads cash and inventory → `assertStateInvariants` rejects inconsistent lots/ledgers.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | All three sale tools uniquely registered; aliases admitted by normalization. |
| Reachable | Pass | Preconditions are disclosed through specific codes and enabling tools. |
| Executed | Pass | Handlers bind qualified machine/operator or queue with an actionable path. |
| Effective | Pass | Rejected deliveries leave state untouched; successful ones move the lot. |
| Observable + recoverable | **Partial** | `NOT_AT_ELEVATOR` lacks a structured `enablingTool` field (prose only) — `EB-07` (Medium). |
| Settled + durable | Pass | Ledger and inventory post once per successful call; invariants guard them. |
| Repeatable + economical | Pass (source) | Guard paths fail safely; no caller price/grade overrides are honoured (`logistics.ts:1038-1041,1437-1442`). |

Stage verdict: **Partially functional** — the commit/rollback core is fully wired; the residual `EB-07` disclosure defect keeps the Observable-and-recoverable gate from a clean pass.
