# Machine-operator specialty (`machine_operator`, minSkill 0.6) — entity-readiness audit

**Recorded persona frame:** seed `farmbench-audit-machineop-01` · ruleset `standard` · opening scenario `tractor, planter and combine with two hired hands` · horizon 365 days (4 phases/day). These are the *recorded* frame for the evidence; no dispatcher probe was run, so nothing here is claimed as `runtime-probed`.

**Method:** source-first. Design docs read first (`lat.md/*.md` excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`); findings re-derived from current `src/farmbench/**` files and symbols. Prior report files in this folder were treated as historical leads only (`MOP-A1..A3`, and the `MO-01..MO-05` caveat preserved in the prompt) and re-verified against current source. No `bun test`, no check chain, no live model provider, no nested subagent, and no source/doc/catalog/config edits were performed.

## Overall verdict

- **Overall: Partially functional.**
- **Technical support: Partially functional.** The role is a distinct 0.6-floor specialty (`WORKER_SPECIALTIES.machine_operator`), is hireable and assignable through `manage_workforce`, gates every field operation through `SPECIALTY_FOR_OPERATION` + `operatorQualifiedForOperation`, and binds only capable, fuelled, serviceable machines via `machineCapabilityVerdict`. Cold-start/lay-up/fuel/grounding/service gates and combine-setting losses are live and persisted. Four material defects keep it short of full: a Night fatigue/overtime double-application, a missing work-window gate on the scheduler's fresh (queued→active) dispatch path, an advisory-only contractor fallback, and skill/fatigue not affecting breakdown or wear.
- **Economic: Not verifiable.** Wages, fuel, wear/service, contractor cost and harvest loss are all priced and flow through `postLedgerEntry` into `scoreFarmRun`. However, the Night wage/fatigue double-application (MO-06) makes the accrued pay figure wrong in source, and source-only arithmetic cannot establish 365-day role profitability for any seed. Fixed-seed terminal-state reachability was not re-probed (no operator authorization for a dispatcher probe).

**Evidence classes used:** `source-verified` (current file/symbol read), `committed-artifact` (dated prose/artifact, not proof of today's behavior), `historical` (prior-audit lead re-checked), `runtime-probed` (none in this audit).

## Gate documents (section 3 gate list)

| Gate | Document | Result |
|---|---|---|
| 1 Exposed | [01-exposed.md](01-exposed.md) | Pass |
| 2 Reachable | [02-reachable.md](02-reachable.md) | Partial (work-window gate missing on fresh dispatch) |
| 3 Executed | [03-executed.md](03-executed.md) | Pass |
| 4 Effective | [04-effective.md](04-effective.md) | Partial |
| 5 Observable and recoverable | [05-observable-recoverable.md](05-observable-recoverable.md) | Pass |
| 6 Settled and durable | [06-settled-durable.md](06-settled-durable.md) | Partial (wage/fatigue double-count) |
| 7 Repeatable and economical | [07-repeatable-economical.md](07-repeatable-economical.md) | Not verifiable |

## Machine-operator-specific stage documents (section 3 stage list 1–13)

| # | Stage | Document | Result |
|---|---|---|---|
| 1 | Identity, role and reachability | [stage-01-identity-reachability.md](stage-01-identity-reachability.md) | Partial |
| 2 | Best/worst working conditions and assignment | [stage-02-conditions-assignment.md](stage-02-conditions-assignment.md) | Partial |
| 3 | Skill, qualification and training | [stage-03-skill-qualification-training.md](stage-03-skill-qualification-training.md) | Partial |
| 4 | Scheduling, capacity and fatigue | [stage-04-scheduling-capacity-fatigue.md](stage-04-scheduling-capacity-fatigue.md) | Partial |
| 5 | Task assignment, review and delegation | [stage-05-task-review-delegation.md](stage-05-task-review-delegation.md) | Partial |
| 6 | Payroll, morale and retention | [stage-06-payroll-morale-retention.md](stage-06-payroll-morale-retention.md) | Partial |
| 7 | Safety, PPE and health | [stage-07-safety-ppe-health.md](stage-07-safety-ppe-health.md) | Partial |
| 8 | Performance, coaching and autonomy | [stage-08-performance-coaching-autonomy.md](stage-08-performance-coaching-autonomy.md) | Partial |
| 9 | Engine hours, service intervals and condition | [stage-09-engine-hours-service-condition.md](stage-09-engine-hours-service-condition.md) | Pass |
| 10 | Cold start, lay-up, fuel reserve, trafficability | [stage-10-cold-layup-fuel-traffic.md](stage-10-cold-layup-fuel-traffic.md) | Partial |
| 11 | Combine setup, header scope and harvest losses | [stage-11-combine-header-losses.md](stage-11-combine-header-losses.md) | Pass |
| 12 | Contractor fallback when capacity is short | [stage-12-contractor-fallback.md](stage-12-contractor-fallback.md) | Partial |
| 13 | Failure modes, economics, invariants, repeatability | [stage-13-failures-economics-repeatability.md](stage-13-failures-economics-repeatability.md) | Not verifiable |

## Cross-cutting

- Findings, severity ranking, exact file/symbol fixes and regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).
- Method, symbol resolution and what was/was not probed: [verification.md](verification.md).

## Resolved since prior audit

The prompt's post-remediation notes name three items resolved in current source. Re-derived from current files (all `source-verified`, not runtime-probed):

1. **Cold-start / lay-up / fuel gates are shared pre-bind and activation gates.** `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` returns `COLD_START_REFUSED`, `MACHINE_LAID_UP` and `FUEL_EMPTY` with `enablingTool` values ('refuel', 'unlay_machine'); it is called from both `tools/registry-work-order-activation.ts#activateOperationWorkOrder` (line ~924) and `engine/scheduler/index.ts#runScheduler` (line ~1044). Not re-reported as open.
2. **Combine setting-window consumers are live with persisted loss.** `engine/machinery.ts#COMBINE_SETTING_WINDOWS`, `#combineRotorLossPct` and `#crackedGrainDockPct` are consumed by `engine/crop-completion-harvest.ts#applyHarvestCompletion` (~line 1048) and `engine/machinery-system.ts#applyCombineLoss` (~line 1559), with `engine/harvest.ts#hasCombineLossApplied` as the single-writer stamp. Not re-reported as open.
3. **`workWindowGateForOrder` is the exported order-level work-window authority.** `engine/work-windows.ts#workWindowGateForOrder` (line 340) and `#workWindowOperationForOrder` (line 331) exist and are called from `tools/registry-work-orders.ts#createOperationWorkOrder` (~line 1058). Its *scheduler fresh-dispatch* call site is still absent — tracked as a **new** finding MO-07, not as a re-report of the resolved item.

Historical caveats MO-01..MO-05 were re-checked: MO-01, MO-02, MO-03, MO-04 remain open (with current evidence), MO-05 is partially resolved (the Night pass now caps fatigue hours once via `dailyLaborCycle`, but re-applies the gain and the overtime premium — see MO-06). The prior folder's `MOP-A1` documentation drift is preserved as MO-12.
