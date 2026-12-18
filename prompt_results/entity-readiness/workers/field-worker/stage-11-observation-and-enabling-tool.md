# Stage 11 — Observation, status and the next enabling tool

**Verdict: Partially functional** — worker state is fully disclosed; pending soil tests and the capacity factors are not in the consolidated observation/readout (FW-02, FW-03), and one enabling tool is inverted (FW-01). [source-verified]. No runtime probe.

## Evidence matrix

| Gate / claim | Current source reality | Source symbol | Evidence class |
|---|---|---|---|
| Observation discloses role, skill, ramp day, fatigue, hours, band wage, no-show risk | `CrewReadinessObservation` has `role`, `skill`, `rampDaysRemaining`, `fatigue`, `hoursUsedToday`/`lastHoursWorked`, `hourlyWageCents`, `noShowProb`, `payAccruedCents`, `withheldPayCents`, `injury` | `observe.ts#CrewReadinessObservation:1766–1861`; `crewPayRampProjection` at `:4626–4630` | source-verified |
| Pending soil tests and next enabling tool in observation | Absent from `buildObservation`; present only in `get_soil_report` (`status`, `availableAt`, `ageDays`) | `observe.ts#buildObservation:4013+` (no soilTest refs); `tools/registry/observe.ts#get_soil_report:945–1050` | source-verified — FW-03 |
| Alerts name the exact gate that closed | Paused-order notices name `rest_worker`, `delegate_work_order`, `resume_work_order`; payroll/comp/review notices name `verify_task`; water/infrastructure gates name their repair/buy tools | `observe-views.ts:4936`; `labor-system.ts:968–982`; `observe-alerts.ts#WATER_REJECTION_SENTENCES` | source-verified |
| Capacity shortfall cause disclosed | `get_action_capacity` shows fewer hours but not `effectiveCrewHoursFactor`/clarity factors | `tools/registry/scheduler.ts#get_action_capacity:265–323` | source-verified — FW-02 |
| `soil_test` worker-gate enabling tool correct | It is not: `workerWithinDailyCap ? 'set_worker_schedule' : 'hire_worker'` is opposite to the paired reasons | `tools/registry/field-work.ts:1206–1212` | source-verified — FW-01 |
| `crewHint` on fresh farm | `buildObservation` publishes `crewHired`/`crewHint` pointing at `hire_worker` when no hands | `observe.ts:4378–4379`; `labour-management.ts#crewStrategyHint` | source-verified |

## Complete trace

- **Public tool / read:** `get_observation`/`runTick` observation, `get_field_status`, `get_soil_report`, `get_action_capacity`, `get_worker_performance`, `get_org_chart`, `get_hire_market`, `get_worker_status`.
- **Registration / availability:** read tools are phase-`*`; no hidden prerequisite for reading worker or soil state.
- **Handler / execution:** `buildObservationContext`/`buildObservationTail` assemble bounded slices; `get_soil_report` gates analytes by `soilTestResultAvailable`.
- **Engine mutation:** none — observation is read-only; `projectAssetWatch` explicitly read-only.
- **Scheduler / Night caller:** Night writes the state (fatigue, pay, notices, paused orders) that the next observation reads; observation never re-derives a parallel value.
- **Persisted state / invariants:** observation reads persisted state only; bounded row caps.
- **Observation / alert:** as above; enabling-tool map is registry-derived (`installRegisteredToolNames(providerVisibleTools())`).
- **Ledger / NAV:** observation reports accrued/payable wages; no settlement performed by a read.
- **Evidence class:** source-verified.

## Findings

- **FW-01 (High)**, **FW-02 (Medium)**, **FW-03 (Medium)**. See `findings-and-fixes.md`.
