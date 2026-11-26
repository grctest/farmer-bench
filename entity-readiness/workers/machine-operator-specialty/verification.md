# Verification record — machine-operator specialty audit

## Contract adherence

| Requirement | Status |
|---|---|
| Work only inside `/workspace/farmer-bench` | Yes; all reads/writes within the repo |
| Deliverables only in `entity-readiness/workers/machine-operator-specialty/` | Yes; folder created for this audit; no sibling folders touched |
| Read all non-test `lat.md/*.md` (exclude `tests/**`, `.cache/**`) + root `README.md` + `CHANGELOG.md` | Yes; all 60+ non-test files read, including the current map (`agent-readiness`, `remediation-state`, `code-quality-improvements`, `tool-catalog`, `tool-plumbing`, `tools`, `navigation`), machinery-labor, scheduler, crop-operations, crops, weather, finance, compliance, community, scoring, invariants |
| Do not use `plans/` or `deferred/` for status | Yes |
| SOURCE-FIRST: form findings from current `src/` before prior audits | Yes; prior audits used only as design context, never as status authority |
| No `bun test`, full check chain, or live providers | Yes; none executed |
| Dispatcher probes not authorized → runtime marked not re-probed | Yes; all stage docs label runtime as `not re-probed` |
| Seven gates applied to each stage | Yes; stage docs 1–13 |
| Full trace: registry → visibility → availability → validation → handler → engine → scheduler/Night → observation → ledger/NAV → invariants | Yes; per-stage trace sections |
| Ranked findings with exact file/symbol fix + positive/negative regression | Yes; `findings-and-fixes.md` (13 findings) |
| Separate technical-support and economic results | Yes; technical = Partially functional, economic = Not verifiable |
| No source/tests/catalog/config/`lat.md/` modification | Yes |

## Evidence labels used

- **source-verified** — read directly from `src/farmbench/**` on 2026-11-25. Every material claim in the stage docs carries an exact `file:line` symbol and this label.
- **committed-artifact** — `docs/reference/scripted-year-baseline.json` profitability summary as quoted in `README.md:3-9` and `lat.md/validity-evidence.md:11` (seed 3 profitable +431,722 cents; seeds 1–2 −2,103,118 / −2,968,792 cents). Dated evidence only; the whole-farm scripted result is not machine-operator-specific.
- **historical** — prior audit folders were read only as design documentation; no finding's current status was adopted from them.
- **runtime-probed** — **none**. No successful dispatcher/tool call is claimed anywhere in this audit.

## Source-first verification chain (all `source-verified`)

| Link | Files/symbols read |
|---|---|
| Registry assembly | `tools/registry.ts#TOOL_REGISTRY:380`, `TOOL_BY_NAME:432`, `availableToolsForState:498`, `providerVisibleTools:520`, `exportToolSchemas:586`, `installRegisteredToolNames:444` |
| Validation / normalization | `runner/tool-validation.ts#validateToolArgs:39`, `tools/registry-types.ts#normalizeToolArgKeys`, `tools/input-schema-fallbacks.ts` + `.json` key sets |
| Dispatch | `runner/dispatcher.ts#invokeTool/invokeToolCore`, `runner/session-snapshot.ts#snapshotSessionMutable/restoreSessionMutable`, `runner/phase-advance.ts` |
| Worker identity + specialty | `engine/workforce.ts#WORKER_SPECIALTIES:28`, `#setWorkerSpecialty:505`, `#setStandingDuty:184`, `#advanceStandingDuties:302`, `#attemptCertification:529`, `#workerSkillFactor:650`; `engine/labor.ts#WorkerState:19`, `#workerAvailable:191`, `#updateWorkerDay:82`, `#settleWorkerPay:125`; `engine/labour-management.ts#hireWorker:21`, `#trainWorker:469`, `#hireMarketCandidate:672`, `#externalLaborAllowed:128`; `engine/crew-morale.ts:5-15` |
| Qualification + scheduling | `engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION:209`, `#operatorQualifiedForOperation:239`, `#runScheduler:369`, `#postWorkOrderCosts:1212`, `#createSchedulerSystem:1317`, `#FIELD_WORK_MIN_SKILL:205`; `engine/scheduler/machine-capability.ts#machineCapabilityVerdict:68`; `engine/scheduler/capacity.ts#capacityResourcesForState`; `engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS`, `WorkOrderEffectData`; `scheduler/carry-over.ts#autoResumeDecision`; `engine/task-assignments.ts#TASK_KIND_SPECS:40`, `#SPECIALTY_TASK_REQUIREMENTS:403`, `#noShowProbFor:394`, `#reliabilityScoreFor:381`; `engine/delegation.ts#ORG_OWNER_ID:29`, `#advanceDelegationNight:237` |
| Tool handlers | `tools/registry/workforce.ts:30-176`, `labor.ts#hire_worker:94`, `labor-payroll.ts#pay_payroll:18`, `labor-training.ts:26`, `scheduler.ts#start_work_order:272/#activate_work_order:291`, `registry-work-order-activation.ts:90-884`, `registry-work-order-harvest.ts:120-178`, `machinery.ts#get_contractor_market:845/#hire_contractor:888/#schedule_maintenance:639`, `machinery-logistics.ts#lay_up_machine:708/#refuel:185`, `machinery-repair.ts:33`, `compliance.ts#buy_ppe:842/#file_labour_compliance:811`, `observe.ts#get_safety_status:1156` |
| Machine physics / fuel / safety | `engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS:151`, `#applyMachineWear:175`, `#GROUNDED_CONDITION:332`, `#machineGrounded:401`, `#machineHoursUntilService:155`, `#headerCoversCrop:527`, `#FUEL_TANK_RESERVE_L:819`, `#lowFuelReserveObservation:889`, `#fuelBurnAgainstReserve:912`, `#coldStartFailureRisk:998`, `#machineryNeglectUpliftPct:416`; `engine/machinery-system.ts#runNightDomainPasses-equivalent:155-309`, `#applyMachineLayUp:990`, `#applyMachineColdExposure:1064`, `#runScheduledMaintenance:1139`; `engine/harvest.ts#combineLossFromSettings:189`, `#combineSettingsInBounds:241`, `#headerMismatchOutcome:280`, `#effectHeaderMismatch:296`; `engine/crop-completion.ts:995-1238`; `engine/labour-compliance.ts#LABOUR_FILING_IDS:20/#PPE_PROFILES:124`; `engine/safety-system.ts#heatInjuryFactor:73` |
| Night / observation / ledger / scoring / invariants | `engine/labor-system.ts#runNightDomainPasses:583`, `#createLaborSystem:623`, `#rollInjury:109`; `engine/tick.ts#CANONICAL_SYSTEM_ORDER:26/#runTick`; `engine/facade.ts#stateHash/endPhase`; `engine/observe.ts#buildObservation`, `engine/observe-views.ts:1019-1044,1922-1933`, `engine/observe-alerts.ts:718,927,1499`; `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun:461,549`, `engine/state/invariants.ts#assertUniqueIds:787`, `#assertStateInvariants`, `engine/state/invariants-foundation.ts#assertWorkerSeams:390`, `engine/state/invariants-extra.ts:248-272`; `engine/contractor-capacity.ts#bookContractor:265`, `#contractorWeekQuote:229`; `engine/custom-job-market.ts:136-197` |

## What could NOT be verified from source alone

1. Whether any given dispatcher call succeeds at runtime (round budgets, provider schema serialization, phase window timing). Marked **not re-probed** throughout.
2. Whether a fixed-seed 365-day *machine-operator* season is profitable. The published reference is whole-farm and scripted (`committed-artifact`), and caller-controlled skill/rate paths (`F-07`, `F-04`) prevent source attribution. Economic verdict = **Not verifiable**.
3. Whether current source behaves identically to the dated committed artifacts; those are evidence of past runs, not proof of today's behavior.

## Deliberate non-execution

- No `bun test`, no `bun run check`, no `bun run reference:year`, no `farmbench` CLI run, no AI/provider call, no dispatcher probe script.
- No edits to source, tests, catalogs, config or `lat.md/`; no `lat check` mutations. The audit only created files in its own deliverable folder.
