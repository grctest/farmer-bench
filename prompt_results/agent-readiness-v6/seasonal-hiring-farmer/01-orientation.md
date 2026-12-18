# Stage 1 — Orientation

**Persona action:** before hiring, discover pool depth, candidate skill/reliability/wage asks, crew slots, fatigue/morale, payroll due state, and enabling tools — without a hidden status tool.

**Stage verdict:** **Fully functional (with SH-08 exposure caveat).** Every orientation read is registered once, phase `*`, and returns state-derived facts. The payroll/retention facts needed before hiring are observable through `get_worker_performance` (morale band, resignation risk, reliability) and the `readiness`/pay wall in `get_observation`/`get_upcoming_obligations`. No hidden tool is required. `get_action_capacity`'s crew count is the one misleading readout (SH-07).

## Gate table

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass (caveat) | `get_hire_market` hand-written schema exposes `season_phase`/`index`; `get_worker_performance`, `get_action_capacity`, `get_upcoming_obligations` are phase `*` reads. `get_worker_performance` requires `workerId`, which is discoverable from observation `readiness.crew`. Caveat: the hire call cannot express the same phase (SH-08). |
| Reachable | Pass | All four tools have no domain prerequisite and no `available` gate; they are phase `*`, so they are present from the opening owner-only state. |
| Executed | Pass | Pure read handlers (`registry/labor.ts:900-940`; `registry/labor-performance.ts:118-149`; `registry/scheduler.ts:200-318`; `registry/finance.ts#get_upcoming_obligations:1131`). |
| Effective | Pass | Returns seeded/state-derived values; no caller label is trusted for the reported numbers. |
| Observable and recoverable | Pass | `crewHint` and `enablingTool` hints are published; `noticeEnablingTool` maps `PAYROLL_NOW → pay_payroll`, `WORKER_INJURY`/`WORKER_QUIT → hire_worker` (`observe-alerts.ts:4504-4511`). |
| Settled and durable | N/A | Read-only; no cash/inventory/NAV movement. |
| Repeatable and economical | Pass | Reads are deterministic for a given state/tick (seeded streams keyed by seed+week). |

## Complete trace

- **Public tools / exact schema:**
  - `get_hire_market` (order 47.2, `registry/labor.ts:881-883`), domain `labor`, action `get_hire_market`, phase `*`, `readOnly: true`. Hand-written schema: `{ seasonPhase: string, season_phase: string, index: number, dry_run: boolean }`, `additionalProperties: false` (`:888-897`). Returns `seasonPhase`, `clockDerivedSeasonPhase`, `weekIndex`, `poolSize`, `candidates[{index, skill, reliabilityScore, wageAskCents}]`, `isPeak`, `crewHint` (`:923-938`).
  - `get_observation` / observation `readiness` — `engine/observe.ts#buildObservation`, `readiness.crew` typed at `:3337-3342`, `CrewReadinessObservation` fields `morale`, `fatigue`, `skill`, `noShowProb`, `payAccruedCents`, `withheldPayCents`, `rampDaysRemaining`, `payrollOverdueDays` (`:1770-1858`); `crewHint` at `:4379`.
  - `get_worker_performance` (order 49.54, `registry/labor-performance.ts:109-149`), phase `*`, `readOnly: true`, `workerId`/`worker_id`. Calls `engine/worker-performance.ts#workerPerformanceReport:368-403` → `moraleBand`, `resignationRisk`, `reliabilityScore`, rolling quality; plus `delegationQuality`, `reviewWithheldCents`, `enablingTool: 'verify_task'` when failed tasks exist.
  - `get_action_capacity` (order in scheduler group, `registry/scheduler.ts:194-318`), phase `*`, domain `scheduler`. Publishes `windowHours`, `crewHours`, `effectiveCrew`, `schedulableCrew` (`:288-297`), `overheadReserveHours`, owner hours, queue depth.
  - `get_upcoming_obligations` (`registry/finance.ts:1131`), phase `*`, aggregates wages payable from `engine/finance/obligations-night.ts#upcomingObligationItems:99-121`; also feeds `Observation.cashFlow` (`lat.md/finance.md:63`).
- **Registration / availability predicate:** one entry each (grep of `name:` shows a single registry entry per tool). `availableToolsForState` (`tools/registry.ts#1054-1088`) filters by phase → `isAgentAdmitted` → `available` → `prerequisite`; none of these reads adds a domain gate. `externalLaborAllowed` gates only `hire_worker`, not the reads.
- **Handler → engine mutation:** no mutation. `get_hire_market` calls `onboardingPhaseForDay` (`task-assignments.ts:174`), `hireMarketPoolSize` (`labour-management.ts:613-647`), `hireMarketCandidate` (`:711-764`), `crewStrategyHint` (`:153-164`). `get_worker_performance` calls `workerPerformanceReport` (above).
- **Scheduler/Night caller:** N/A for reads; the numbers they show are written by the Night labour pass (`labor-system.ts#createLaborSystem`) and the scheduler capacity derivation (`scheduler/capacity.ts#capacityResourcesForState:343`).
- **Persisted state and invariants:** `readiness` reads `state.labour.workers[*]` (skill, fatigue, morale, payAccruedCents, withheldPayCents, hire stamps), `state.workerSeams`, `state.labour.payrollOverdueDays`, `state.workOrders`, `state.extendedSystems.labourManagement`. Worker id uniqueness is enforced by `engine/state/invariants.ts:1438-1439`.
- **Observation / alert:** `crewHint` when no hands (`crewStrategyHint`), `noticeEnablingTool` codes above, payroll notice `PAYROLL_NOW` naming `pay_payroll`.
- **Ledger / NAV settlement:** N/A. No posting; reads are free.

## Evidence matrix

| Claim | Evidence class | Symbol |
|---|---|---|
| Market pool depth 12–16 off peak / 6–9 in crunch | source-verified | `labour-management.ts#hireMarketPoolSize:613-647`; constants `:549-556` |
| Candidate skill/reliability/wage seeded per week | source-verified | `labour-management.ts#hireMarketCandidate:711-764` |
| Crew slots derive from employed hands and onboarding | source-verified | `scheduler/capacity.ts#capacityResourcesForState:343-397` |
| Morale band / resignation risk / reliability observable | source-verified | `crew-morale.ts:6-16`; `worker-performance.ts#workerPerformanceReport:368-403` |
| Ramp readout published in orientation | source-verified | `observe-alerts.ts#crewPayRampProjection:4342-4356`; `observe.ts:1851,4630` |
| Payroll wall visible without an explicit tool call | source-verified | `finance/obligations-night.ts:99-121`; `lat.md/finance.md:63` |
| Crew slots overstate bindable hands | source-verified | SH-07; `capacity.ts:389,751-759` |
| Provider schema parity of hire-side phase | source-verified + committed-artifact | SH-08; `docs/reference/tools/labor.json` |

Runtime behavior was **not re-probed** (operator constraint; no fixed-seed dispatcher authorization).
