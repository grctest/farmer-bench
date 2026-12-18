# Stage 7: Observation and alerts

**Stage verdict: Fully functional** — evidence class **source-verified**. No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `get_machinery_status`, `get_observation`, `get_work_orders`, `get_notices`, `get_nav_breakdown` are provider-visible |
| Reachable | PASS | Status reads are phase `M/A/E` or `'*'`; no domain prerequisite hides them |
| Executed | PASS | `buildObservation` and machinery status project persisted state on every round |
| Effective | PASS | Condition, hours, attachment, service due, cold-start, lay-up, mud and fuel are disclosed with next enabling tools |
| Observable and recoverable | PASS | Alerts name registered tools via `noticeEnablingTool`/`validateRegisteredToolReference` |
| Settled and durable | PASS | Reads are projections only; no mutation, no second posting |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run executed |

## Complete trace

- **Public tool/action & schema:** `get_machinery_status` (`machinery`, order 43, generated read schema); `get_observation`, `get_fields`, `get_inventory`, `get_work_orders`, `get_notices` (`observe` domain, `'*'`, order 0+); `get_nav_breakdown` (observability, 6.6). `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (691–822).
- **Registration & availability predicate:** unique entries in `TOOL_REGISTRY`; `providerVisibleTools`/`availableToolsForState` keep read tools available in all phases; enabling-tool names validated by `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference`.
- **Handler:** status handler projects every owned machine (691–822); `src/farmbench/engine/observe.ts#buildObservation` assembles fields, work orders, alerts, deadlines, notices and valuation.
- **Engine mutation:** none. `src/farmbench/engine/observe-alerts.ts` derives machinery alerts from state.
- **Scheduler/Night caller:** the provider loop rebuilds `buildObservation` per round; Night notices feed the alert wall.
- **Persisted state & invariants:** all reads come from persisted machine/order/notice state; no caller-supplied quantity or identity is trusted (`lat.md/tools.md`).
- **Observation/alert:** machinery-specific rows and alerts below.
- **Ledger/NAV settlement:** `get_nav_breakdown` reconciles the machinery bucket (`src/farmbench/engine/scoring.ts#reconcileNavBreakdown`), which sums `machine.resaleValueCents` (780–781).
- **Exact source symbols:** `src/farmbench/engine/observe.ts#buildObservation`, `#fuelReserveByMachine` (266–284), `#Observation.assetSales` (2438–2459); `src/farmbench/engine/observe-alerts.ts` machinery alerts (1097, 1668–1710).

## Entity-specific checks (prompt section 3, stage 7)

- **Condition/hours/attachment state, source-verified:** `get_machinery_status` emits `condition`, `engineHours`, `attachmentId`, `headerId`, `configure`, `installedOptions`, `hoursUntilService`/`dueInHours`, `mudWorkHours`, `resaleValueCents`, `saleQuoteCents`, `fullConditionValueCents`, `conditionAtResaleCents` and `estimatedAgeYears` for each owned machine (691–822). A purchased bucket therefore appears as its own row, distinct from `skid_loader`.
- **Service due, source-verified:** `hoursUntilService`, `dueInHours`, `dueInKm`, `maintenanceScheduled`, `odometerKm`, `readyTick`, `partsStatus`, `repairTimeDays`, `repairResumeWorkOrderIds` are published (697–726); `observe-alerts.ts` adds a due-service alert with `enablingTool: 'schedule_maintenance'` (1097–1110).
- **Cold start / lay-up / mud, source-verified:** status publishes `freezing`, `freezingBasis`, `coldStartRiskPct`, `coldExposureApplicable`, `laidUp`, `layUpYearIndex`, `setupHint`; alerts name `refuel`, `unlay_machine` and `get_field_status` (1668–1710).
- **Next enabling tool, source-verified:** rejection and alert codes use registered names — e.g. `UNKNOWN_MACHINE` → `buy_machine` (`machinery-configure.ts` 58), `DUE_SERVICE` → `schedule_maintenance` (136), `SALE_REQUIRES_LIEN_RELEASE` → `release_lien` (`machinery.ts` 1500), `MACHINE_IN_USE` → `cancel_work_order` (1516).
- **Note (not ranked):** `Observation.assetSales` (2438–2459) is declared but has no writer in current source; `get_machinery_status` and `get_nav_breakdown` are the live, authoritative reads, so this is a benign declaration drift rather than a bucket-loop defect and is not counted as a finding.

## Findings

No stage-specific open finding. Back to the [pack index](README.md).
