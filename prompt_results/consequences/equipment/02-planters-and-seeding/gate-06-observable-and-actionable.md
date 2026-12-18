# Gate 6 - Observable and actionable

Do planting deadlines, stand counts, calibration/service/breakdown alerts and field status
disclose cause, severity, ids, deadline and enabling tool before loss?

## Trace record

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `get_observation`, `get_field_status`, `get_notices`, `get_machinery_status`, `get_work_order_resume`, `get_replant_advice`, `get_action_capacity` **[source-verified]** |
| Registration/availability predicate | observe domain phase `*`; notices projected from persisted state |
| Handler | `tools/registry/observe.ts#observeToolEntries`; `tools/registry/observability.ts#observabilityToolEntries` |
| Engine mutation | none - read-only projections from `engine/observe.ts#buildObservation`, `engine/observe-alerts.ts`, `tools/work-order-planning.ts#plantingWindowDeadlines` |
| Scheduler/Night caller | `engine/observe-alerts.ts#noticeEnablingTool`; `engine/scheduler/carry-over.ts#autoResumeDecision` |
| Persisted state | notices, deadlines, field stand/crust loss, machine condition/service/calibration stamps, paused orders |
| Observation/alert | planting windows, frost/crust/replant, `PLANTER_UNCALIBRATED`, `SERVICE_DUE`, `MACHINE_GROUNDED`, `MACHINE_BREAKDOWN`, `SEED_INVENTORY_SHORTAGE`, `FUEL_RESERVE_LOW` |
| Recovery action | each alert names a tool; see the resolution table |
| Buyer/disposal gate | n/a (read path) |
| Ledger/NAV settlement | n/a (read path) |
| Exact source symbol | `engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE`; `tools/work-order-planning.ts#plantingWindowDeadlines` |
| Evidence class | source-verified |

## Alert resolution

| Alert / notice | Published by | Enabling tool | Timing before loss |
|---|---|---|---|
| Planting window deadline | `plantingWindowDeadlines` | `plant_field` | yes - keyed by field/crop due day for unplanted fields with no pending order |
| Outside catalog window | `outsideCatalogWindowWarning` | n/a (non-blocking warning) | yes |
| Frost risk | `plantingFrostAssessment` -> `FROST_RISK` | `plant_field` with `frostOverride` | yes, at order creation |
| Cold seedbed zero yield | `COLD_SEEDBED_ZERO_YIELD` | `plant_field` with advice to wait | yes |
| `PLANTER_UNCALIBRATED` | `machinery-system.ts#applyCalibrationConsequences` | `calibrate_equipment` (via `NOTICE_TOOL_BY_CODE`) | **after** the first lossy plant pass; no pre-plant calibration check in the planting tool |
| `SERVICE_DUE` | `machinery-system.ts#runScheduledMaintenance` | message names `schedule_maintenance`; **no `NOTICE_TOOL_BY_CODE` entry** (only `DUE_SERVICE` is mapped) | same Night as the overdue clock |
| `MACHINE_GROUNDED` | `machinery-system.ts` | `repair_machine` | when condition <40 pauses work |
| Machine breakdown pause | `pauseWorkOrder(..., 'machine breakdown')` | observation alert names `repair_machine` and `activate_work_order` (per `lat.md/tools.md`) | when the order pauses |
| `SEED_INVENTORY_SHORTAGE` | `engine/input-market.ts#inputMarketObservation` | `order_input` | before the seed need is met, per active plant order |
| `FUEL_RESERVE_LOW` | `engine/machinery.ts#lowFuelReserveObservation` | `refuel` | before a dry tank pauses the order |
| Crust/replant | `engine/observe-alerts.ts` canola/crust alerts | `get_replant_advice`, `plant_field` | after crust loss, before the final-planting deadline where published |

## Gate-specific proof

- Deadlines carry ids and due days; notices carry machine/order ids.
- One resolution gap is concrete: `SERVICE_DUE` is emitted as a raw notice code with no entry
  in `NOTICE_TOOL_BY_CODE`, so `noticeEnablingTool` cannot attach an enabling tool even though
  the message text names `schedule_maintenance`. The adjacent `DUE_SERVICE` refusal code *is*
  mapped.
- The calibration warning is reactive: `createPlantingWorkOrder` never reads
  `calibrationDays.planter`; the first disclosure is the `PLANTER_UNCALIBRATED` notice from
  the pass that already applied the 12% thinning.

**Verdict: Partially functional.** Window, frost, shortage, breakdown, grounding and fuel
alerts are actionable and id-bearing; calibration is disclosed only after the loss, and the
service notice has no resolved enabling-tool field.
