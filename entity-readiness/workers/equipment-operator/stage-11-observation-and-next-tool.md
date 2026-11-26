# Stage 11 — Observation, status and the next enabling tool

**Stage verdict: Partially functional.** Observations expose role/skill/certs/fatigue/qualifications and many gate-specific alerts, but omit wage, no-show risk, specialty and hours actually used, mislabel withheld pay as accrued pay, and provide no enabling tool for an exhausted-operator pause.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate |
|---|---|---|---|
| Observation discloses role, skill, certs, fatigue and qualified operations | `src/farmbench/engine/observe-views.ts#crewReadiness:1917-1937`; `observe.ts#CrewReadinessObservation:733-752` | source-verified | Observable pass |
| Observation discloses specialty, hours used, wage, no-show risk | same symbols — **not present** | source-verified | EO-12 |
| `payAccruedCents` actually returns `withheldPayCents` | `observe-alerts.ts#crewPayRampProjection:1487-1493` | source-verified | EO-07 |
| Blocked work shows reason, machine/calibration and `operatorQualified` | `observe-views.ts#workOrderGateView:1983-2015`; `observe.ts#WorkOrderObservation:796-835` | source-verified | Observable pass |
| Cold-start risk visible before commitment | `observe.ts:1433-1441` | source-verified | Observable pass |
| Enabling tool for spray/haul/exhaustion rejection | `delegation.ts:282-289`; `registry-work-order-activation.ts` rejection `data`; `observe-views.ts:2093-2108` | source-verified | EO-04 |
| Notices deduplicated for recoverability | `core/ids.ts#uniqueNoticeId`; `labor-system.ts:871-883` | source-verified | Recoverable pass |

## Full end-to-end trace

**Public tool / action + exact schema.** `get_observation` (`mode`, `focus` aliases), `get_work_orders`, `get_action_capacity`, `get_worker_performance`, `get_hire_market`, `get_machine_status`, `get_labour_compliance_status`. All read-only and phase `*`/M/A/E; generated schemas include `mode`, `workerId`, `work_order_id`.

**Registration / availability predicate.** `observeToolEntries`, `observabilityToolEntries`, `laborPerformanceToolEntries`, `workforceToolEntries` spread once (`registry.ts:114,116,172-173`). Reflection phase exposes only memory/end_day/reflect at dispatcher level (`registry.ts:446-450`), so operator reads are available in interactive phases.

**Handler.** `buildObservation` (`observe.ts:1660-1900`) assembles views from `observe-views.ts`; `get_observation` result is augmented with telemetry via `withObservationRounds` (`dispatcher.ts:1462-1468`). Provider prompts keep high-severity alerts and enabling tools under truncation (`lat.md/remediation-state.md:19-21`, committed-artifact).

**Engine mutation.** None (read-only).

**Scheduler / Night caller.** Observation is a reporting pass with no TickSystem factory (`tick.ts:17,41-42`); the provider loop rebuilds it each round; Night produces the notices consumed by the next observation (`labor-system.ts:792-883`).

**Persisted state + invariants.** Read surfaces derive from `labour.workers`, `workerSeams`, `workOrders`, `machinery.machines`, `state.notices`. Notice ids deduplicated by `uniqueNoticeId` (`core/ids.ts`).

**Observation / alert.** Alert messages for proposed/queued/weather/zone/breakdown work name their tool (`observe-views.ts:2067-2106`); `operatorQualified === false` adds `requires: 'operator not qualified'` (`:2082-2083`); but `paused_operator` with `operator_exhausted` gets no `enablingTool` and only a bare reason message.

**Ledger / NAV settlement.** Observation reports `NAV` and cash-flow/payable wall; `payAccruedCents` misreport (EO-07) can mislead a payroll decision, but no posting is caused by the read.

**Exact source symbols.** `observe.ts#buildObservation`, `#CrewReadinessObservation:733`, `#WorkOrderObservation:796`, `#infrastructure:1433`; `observe-views.ts#crewReadiness:1917`, `#buildAlerts:2044`, `#workOrders:1983`; `observe-alerts.ts#crewPayRampProjection:1487`; `delegation.ts#enablingTool:287`.

**Evidence class:** source-verified; committed-artifact for prompt truncation behavior; no runtime probe.

## Findings raised

EO-04 (Medium), EO-07 (Medium), EO-12 (Low). See `findings-and-fixes.md`.
