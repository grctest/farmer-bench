# Gate 6 - Observable and actionable

`irrigate` gates, `waterOpsAlerts`, `waterSystemStatus`, `winterisationStatus`,
`burstPipeOutcome` and infrastructure notices must disclose cause, ids and
deadline in time. All rows are **source-verified** unless marked.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `get_water_status`, `get_winterisation_status`, `get_infrastructure_status`, `manage_water_ops action=status`, `get_observation`, `get_herd_status`, `get_field_status` |
| Registration/availability predicate | All reads phase `*` or `'*'` entries |
| Handler | `water.ts#waterToolEntries`, `infrastructure.ts#infrastructureToolEntries`, `water-operations.ts#waterOpsToolEntries`, `observe.ts#buildObservation` |
| Engine mutation | None (reads); notices are written by the mutating handlers and Night passes |
| Scheduler/Night caller | `observe-views.ts` alert fan-in includes `waterOpsAlerts`; `advanceInfrastructureNight` emits due/failure notices |
| Persisted state | Notices, field water-service projection, winterisation/burst fields, asset failure fields, trough records |
| Observation/alert | `PIPE_BURST_ACTIVE`, `BURST_PIPE`, `PIVOT_UNIFORMITY`, `IRRIGATION_OVERAPPLICATION`, `IRRIGATION_CAPACITY_CLAMPED`, `WATER_CALLER_INPUT_IGNORED`, `STOCK_WATER_FROZEN`, `PUMP_DEPENDENT_ORDER_BLOCKED`, `FROST_PROTECTION_RESULT`, `SENSOR_DRIFT_DUE`, `INFRASTRUCTURE_INSPECTION_DUE`, `INFRASTRUCTURE_FAILED`, winterisation overdue, water-ops frost/trough alerts |
| Recovery action | Every notice names or implies a tool except the water-ops alerts |
| Buyer/disposal gate | n/a |
| Ledger/NAV settlement | n/a |
| Exact source symbol | `src/farmbench/engine/water-operations.ts#waterOpsAlerts` |
| Evidence class | source-verified |

**Verdict: PARTIAL.** Most water failures are observable with a cause and an
enabling tool; three gaps reduce actionability.

## What is disclosed

- The order-time gate returns typed codes with field ids and, for well capacity,
  `suggestedMm`, `enablingTool: irrigate_field` and remedies
  (`field-work-irrigation-gates.ts#assertIrrigationOrderGates`,
  `water-rights.ts#checkIrrigationFeasibility`).
- `get_water_status` publishes per-field `winterisation` (winterised, overdue,
  dueDay), `burst`/`burstUntilDay`/`repairDeadline`, the same well-capacity
  authority used at settlement, today's pumped depth and a labelled energy
  projection (`projectedEnergyAdvisory: true`).
- `get_winterisation_status` publishes `deadlineDay`, `burstRepairCostCents`
  65,000, `daysUntil`, `burstActive`, `burstUntilDay` and the next enabling tool.
- The field water-service projection (`observe-alerts.ts#fieldDecisionProjection`)
  publishes `nextRejectionCode`, a plain-language `nextRejectionReason` from
  `WATER_REJECTION_SENTENCES`, `pivotUniformityFactor`, `droughtSeverity`,
  `priorityYear`, `expiresYearIndex` and an `enablingTool`; it is explicitly
  `basis: advisory-projection`, `settlementInput: false`.
- Night notices `BURST_PIPE`, `PUMP_DEPENDENT_ORDER_BLOCKED`,
  `INFRASTRUCTURE_FAILED_*` and `SENSOR_DRIFT_DUE` carry `enablingTool` values
  that resolve to registered tools.

## Gaps

1. **Winterisation is alerted only after the deadline.** The observation alert
   fires when `winter.overdue` is true (day > 280). There is no deadline row
   before day 280, so the agent learns of the 65,000c exposure only after it is
   late. The same alert loop does not test
   `hasIrrigationSystem`, so a field with no irrigation at all also receives
   "call winterise_irrigation", which the tool then refuses with
   `NO_IRRIGATION_SYSTEM`.
2. **`waterOpsAlerts` entries carry no `enablingTool` and no deadline.** They
   are `{id, kind, message, severity}` only; the observation fan-in cannot infer
   a tool from the messages ("Frost protection due on X", "Stock water freezing
   on Y"), so these alerts render without an enabling tool.
3. **The burst-spill reporting notice is unreachable.** `SPILL_REPORTABLE` is
   only emitted by `clearBurstWithSpillContainment`, which has no caller.

## Lower-severity readout defect

`get_water_status` computes each right's `remainingLitres` as
`(annualLimitMl - usedMl) × 1e6`, ignoring `allocationMl` and `curtailmentPct`,
while the settlement gate and `fieldWaterBudgetView` use
`remainingMlForRight`. The readout can overstate usable water in a curtailed
year (see `findings-and-fixes.md` FB-11-08).
