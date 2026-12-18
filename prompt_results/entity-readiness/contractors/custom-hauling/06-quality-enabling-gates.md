# Stage 6 — Quality of service and enabling-tool gates

**Audit record.** Seed `audit-hauling-2026` · ruleset `standard` · opening `buildStartingState` (F-001 40 acres, owned `grain_truck_25t`) · horizon 365 days / 1,460 ticks. Runtime not re-probed.

**Stage verdict: Fully functional at the recorded-only boundary.** The hire bypasses no real haul gate because it performs no haul; the real delivery path keeps every gate. The one caveat is that the hire cannot substitute for the delivery path at all.

## Evidence matrix

| # | Claim | Evidence class | Exact source | Verdict |
|---|---|---|---|---|
| 6.1 | The hire does not bypass CDL/farm-exemption or axle limits, because those gates live on the real delivery path | source-verified | `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` (CDL gate for `haul`); `src/farmbench/engine/task-assignments.ts#cdlGateForHaul`; `src/farmbench/engine/crop-haul.ts#haulLoadGate` (387–455) checks payload, GVW and spring axle limit |
| 6.2 | Load weight, bin stock and buyer receiving windows stay enforced on the actual delivery path | source-verified | `logistics.ts#haul_load` (946–1294): lot unit, available/committed bushels, same-day delivery booking, truck gate, freight, receiving queue; `#schedule_delivery` (1295–1402): receiving slots and capacity; `#settle_elevator` (1403–…) requires elevator storage, quality gates, lien, standing |
| 6.3 | The hire itself binds no truck, operator or receiving slot | source-verified | `hire-contractor.ts` immediate/booking branches never touch `capacityResources`, `haulLoadGate` or the delivery queue |
| 6.4 | No caller-supplied delivery label converts a booking into inventory movement | source-verified | The booking stores no lot or bushels; the immediate path only echoes them (2.5, 2.7) |
| 6.5 | The observation distinguishes "capacity booked" from "grain delivered" and names the next enabling tool | source-verified | `recordedOnly`, `nextEnablingTool` on the booking row (`observe-views.ts:5445-5453`); settlement notice (`coop-system.ts:1410-1413, 1446`) |
| 6.6 | The hire substitutes for an unavailable owned truck/operator | source-verified | **No**: no truck/operator/crew capacity is created or consumed by a `hauling` hire (`contractorBookingFieldEffect` returns `state`; immediate branch binds nothing). The real `haul_load` still needs a serviceable haul-capable truck and an operator |
| 6.7 | The hire is distinct from `trucking`, `combine_harvest`, `tiling` and `baling` | source-verified | Distinct service ids in `CONTRACTOR_SERVICE_IDS` (27–37); recorded-only set `{baling, hauling, trucking}` (`hire-contractor.ts:68-72`); combine/till/tiling carry real field-effect branches (866–1210) |
| 6.8 | Livestock feed deliveries, bin drawdown and elevator receiving are touched only by the true delivery path | source-verified | The hire mutates none of them; `haul_load` consumes the delivery booking and creates the elevator receipt via `applyHaulWorkOrder` (`crop-haul.ts:463-…`), `settle_elevator` consumes it |

## Full trace

| Layer | Detail |
|---|---|
| Public tool/action and schema | `hire_contractor` vs the real path `schedule_delivery`, `haul_load`, `settle_elevator`, `sell_spot {scheduleHaul:true}`. |
| Registration and availability predicate | `hire_contractor` `M/A/E` + external labour; delivery tools `M/A/E` (logistics). |
| Handler | `hireContractorToolEntry`; `logisticsToolEntries` for the real path. |
| Engine mutation | Hire: ledger + standing (+ inert order). Delivery: `applyHaulWorkOrder` moves the lot into elevator storage and charges handling; `settle_elevator` posts the ticket. |
| Scheduler/Night caller | Haul work orders run through `runScheduler` with truck/operator binding; the hire's synthetic order is already complete and never dispatched. |
| Persisted state and invariants | Hire: ledger + booking. Delivery: `WorkOrderState` with `effectData.kind='haul_grain'`, received lot `L-<order>-ELEV`, elevator settlement rows. |
| Observation/alert | Booking `nextEnablingTool`; haul-order alerts name `activate_work_order` then `settle_elevator` (`observe-alerts.ts:2978-3001`). |
| Ledger/NAV settlement | Hire: `contractor_expense`; delivery: `marketing` freight and `storage` handling; settlement: elevator receivable/cash. |
| Exact source symbols | `haulLoadGate`, `scheduleHaulBooking`, `applyHaulWorkOrder`, `operatorQualifiedForOperation`, `cdlGateForHaul`, `contractorBookingFieldEffect`. |
| Evidence class | source-verified. |

## Detail

The separation is clean in source. A `hauling` hire cannot deliver grain: no received lot is minted, no elevator ticket is touched, no bin is drawn down, and the only way grain reaches `settle_elevator` is through a completed `haul_grain` work order created by `haul_load` (or `sell_spot` with `scheduleHaul`). Because the hire performs no haul, it cannot bypass the CDL, axle, payload, receiving-window or quality gates that the real path enforces.

The converse is the real limitation: the hire also does nothing when the owned truck/operator is unavailable. An agent that reads the service name ("custom hauling") as a substitute for its own truck will pay and get no delivery capability. The tool description is honest about the record-only nature, and the response names `haul_load`, so this is a discoverability/expectation issue rather than a gate bypass. It is recorded here and priced under stage 12.

## Findings raised

- HL-H3 (High) — the scheduler's capacity-shortfall hint promises this service can cover a queued haul.
- HL-M6 (Medium) — no durable record of an immediate hire.
- HL-L5 (Low) — lot/bushel echo without reservation.
