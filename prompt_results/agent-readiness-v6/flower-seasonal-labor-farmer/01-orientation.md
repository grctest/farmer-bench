# Stage 1 — Orientation (see the crew and the next enabling tool before the bloom peak)

**Configuration for every row below:** seed `1` (recorded, not executed) · ruleset `realism_v1` · opening `standard`/`CANONICAL_OPENING_ID` (`home_place_40`, `F-001`, 40 ac, 10,000,000c cash, 5,000,000c operating line; no employed hands, no flower cooler, no flower stand) · active domains `farm, machinery, storage` · horizon 365 days / 1,460 ticks · runtime **not re-probed**.

## Stage verdict: Fully functional (source-verified wiring; no runtime success claim)

The six requested reads are registered once, phase-`'*'` or M/A/E, read-only, provider-visible, and derive their answers from persisted state. An agent can see candidate depth and wage asks, the org chart, worker exposure/PPE/fatigue, performance, schedulable capacity and the whole-farm observation with its `crewHint` before any cut window opens. The one caveat is carried into stage 2: `get_hire_market`'s `seasonPhase` is a caller-supplied lens that the handler reports as ignored while actually using it (FSL-02).

## Evidence matrix

| Check | Public tool / schema | Registration & availability | Handler → mutation / Night | Observation / alert | Exact source symbol | Evidence class | Gate |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Candidate depth, skill, wage asks | `get_hire_market` — hand-written closed schema `seasonPhase`, `season_phase`, `index`, `dry_run` (`additionalProperties:false`) | single `laborToolEntries` entry order 47.2, phase `'*'`, `readOnly:true` | no state mutation; reads `hireMarketPoolSize(seed, phase, week)` and each `hireMarketCandidate`; returns `isPeak`, `poolSize`, `candidates`, `crewHint` | result data itself; `crewStrategyHint(state)` names hire/ramp next step | `tools/registry/labor.ts#get_hire_market:883-940`; `engine/labour-management.ts#hireMarketPoolSize:613-647`, `#hireMarketCandidate:711-764` | source-verified | Pass (with FSL-02 caveat) |
| Org chart / supervision | `get_org_chart` | `delegationToolEntries`, hidden until first hire (`available` gating in dispatcher) | read-only; `orgChart` from worker seams, span bounded | `get_delegation_status` mirrors supervisors | `tools/registry/delegation.ts#get_org_chart:120`; `engine/delegation.ts#orgChart`, `#OWNER_SPAN_OF_CONTROL` | source-verified | Pass |
| Worker exposure / PPE / fatigue | `get_worker_exposure` — generated schema via `COMMON_TOOL_ARG_KEYS` (`workerId`) | `laborToolEntries`, phase `'*'`, `readOnly:true` | read-only; `ppeStatus`, `workerStrainExposure`, `reserveHoursForState`, `ownerHoursStatusForState`, `crewPoolStatus`, `workWindowLabourStatus` | returns `ppe`, `incidents`, `exposure`, `capacity`, `performance` | `tools/registry/labor.ts#get_worker_exposure:2085-2130`; `engine/labour-compliance.ts#ppeStatus:232-251`; `engine/workforce.ts#reserveHoursForState:910-917` | source-verified | Pass |
| Worker performance / review discipline | `get_worker_performance` — `workerId` | `laborPerformanceToolEntries` order 49.54, phase `'*'`, `readOnly:true` | read-only; `workerPerformanceReport`, `delegationQuality`, failed-review withholding | `enablingTool: 'verify_task'` when failed reviews exist | `tools/registry/labor-performance.ts#get_worker_performance:111-149`; `engine/worker-performance.ts#performanceScore:53` | source-verified | Pass |
| Schedulable capacity | `get_action_capacity` | `schedulerToolEntries` order 194 | read-only; `capacityResourcesForState`, `phaseCapacity`, reserve hold, `capacityTruthView` | publishes used/remaining hours, reserve, governing constraints | `tools/registry/scheduler.ts#get_action_capacity:194`; `engine/scheduler/capacity.ts#capacityResourcesForState`, `#capacityTruthView`, `reserveHoursForState` | source-verified | Pass |
| Whole-farm observation and next tool | `get_observation` | `observeToolEntries` order 0, phase `'*'`, `readOnly:true` | read-only; `buildObservation` includes `crewHint` pointing at `hire_worker` when no employed hands | observation slices cap 8 alerts / 8 deadlines / 25 notices | `tools/registry/observe.ts#get_observation:316`; `engine/observe.ts#buildObservation`; `engine/observe-alerts.ts#domainObservationAlerts:3003-3019` | source-verified | Pass |

## Full trace

**Exposed.** `TOOL_REGISTRY` is built once by sorting `orderedTools`, wrapping dry-run domains, canonicalizing each provider schema and attaching a dispatch-only `validationInputSchema` (`tools/registry.ts#TOOL_REGISTRY:844-905`). `TOOL_BY_NAME` throws on duplicate names (`:908-917`). `providerVisibleTools()` returns admitted registry tools plus aliases (`:968-970`), and `isAgentAdmitted` rejects `placeholder`/`agentSafe:false` (`:962-964`). None of the six reads is a placeholder or shadow registration.

**Reachable.** All six are phase `'*'` or M/A/E; `availableToolsForState` (`:1054-1088`) filters on `available`/`prerequisite` and state, and the dispatcher re-checks phase, prerequisite and per-session availability before validation (`runner/dispatcher.ts#invokeToolCore:1178-1326`). At the recorded opening with no hired hands, labor reads are still visible and `get_observation` publishes `crewHint: hire_worker`; delegation tools are the ones gated behind the first hire. No caller-forged value is needed to see candidate depth or capacity.

**Executed.** `invokeTool` → `invokeToolDispatch` → `invokeToolCore` applies call-id fingerprinting, idempotency caching, arg-shape check, `normalizeToolArgKeys(args)` and `validateToolArgs` (`dispatcher.ts:944-1071, 1346-1381`). Only canonical keys reach the handler. All six handlers are pure reads; they do not mutate state.

**Effective.** The published numbers are engine-derived: `hireMarketPoolSize` draws 12–16 off-peak / 6–9 in a crunch from the seeded `labor.market` stream; `ppeStatus` reads persisted PPE stock; `get_action_capacity` reads the same fleet/payroll state the scheduler binds against. (The off-clock `seasonPhase` lens is the one exception, reported as FSL-02 in stage 2.)

**Observable and recoverable.** Each read returns explicit codes and enabling hints (`hire_worker`, `buy_ppe`, `verify_task`, `get_labour_compliance_status`); rejections are structured `VALIDATION_ERROR`/`UNKNOWN_TOOL`/`TOOL_NOT_AVAILABLE` envelopes and never mutate state (`dispatcher.ts#rejectedToolEnvelope` paths). No hidden state is required.

**Settled and durable.** No cash, inventory or NAV movement in this stage. Invariants on the seams these reads expose are hub-checked (`engine/state/invariants.ts#assertStateInvariants`, `invariants-extra.ts#assertStandingDutiesState:1744`).

**Repeatable and economical.** Reads are idempotent and safe to repeat each round. Technical support is live; economic viability is not established by any read and was not probed.

## Findings at this stage

None newly derived. FSL-02 is recorded here only as the caveat on `get_hire_market`'s `seasonPhase`; its full fix is in `findings-and-fixes.md`.
