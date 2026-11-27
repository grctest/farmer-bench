# Verification record — flower cutting crew audit

## Method

1. Read every non-test Markdown file directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Current-map files used for intent: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`; domain intent from `machinery-labor.md`, `scheduler.md`, `crops.md`, `crop-operations.md`, `community-welfare.md`, `compliance-trade.md`, `finance.md`, `enterprise-economics.md`, `weather.md`, `tool-domains.md`, `state-model.md`, `state-seams.md`, `scoring.md`, `invariants.md`. `plans/` and `deferred/` were not used for status.
2. `lat search` returned no results (no embedding key); direct reads were used. A case-insensitive search of `src/**/*.ts` for `flower_cutting`, `cut_flowers`, `sunflower_flowers`, `stemCutRate`, `flower_cutter` returned zero matches.
3. Formed findings source-first from the current tree; prior audits were not consulted for status. Traced `TOOL_REGISTRY:578` → `providerVisibleTools:736` → `exportToolSchemas:802` → `availableToolsForState:714` → `validateToolArgs:39` → `normalizeToolArgKeys:325` → `invokeTool:832` → handler → engine → scheduler/Night → observation → ledger/scoring → `assertStateInvariants:102`.
4. Ran caller searches for every named helper (`WORKER_SPECIALTIES`, `workerSkillFactor`, `attemptCertification`, `setStandingDuty`, `hireMarketCandidate`, `hireWorker`, `SPECIALTY_FOR_OPERATION`, `operatorQualifiedForOperation`, `WORK_ORDER_OPERATIONS`, `WorkerState`, `workerAvailable`, `fatigueGainForHours`, `updateWorkerDay`, `settleWorkerPay`, `assertWithholdingReconciled`, `OWNER_OPERATOR_BANDS`, `ownerLaborCostCents`, `HOURS_PER_ORDER_PHASE_TICK`, `dailyLaborCycle`, `createLaborSystem`, `runNightDomainPasses`, `PPE_PROFILES`, `usablePPEQuantity`, `ppeHazardFactor`, `buyPPE`, `LABOUR_FILING_IDS`, `fileLabourFiling`, `advanceLabourComplianceNight`, `heatInjuryFactor`, `safetyIncidentRate`, `TASK_KIND_SPECS`, `noShowProbFor`, `reliabilityScoreFor`, `ORG_OWNER_ID`, `payrollPenaltyNight`). An unwired helper is reported as such.
5. Applied all seven gates per stage and wrote a per-stage evidence matrix with exact `file#symbol:line` and an evidence label per material claim.

## What was and was not done

| Item | Status |
|---|---|
| Read all non-test `lat.md/*.md`, README, CHANGELOG | Done |
| Source-first findings from current `src/` | Done |
| Exact `file#symbol:line` verification for every cited symbol | Done |
| `lat search` | Attempted; no results (no embedding key) |
| `bun test` | Not run (explicitly out of contract) |
| Full `check` chain | Not run (explicitly out of contract) |
| Live model provider | Not used |
| Public-dispatcher probe | Not authorized; runtime **not re-probed** |
| Source/test/catalog/config/`lat.md/`/prompt modification | None |
| `entity-readiness/README.md` or any other index | Untouched |
| Sibling audit folders | Untouched |

## Evidence labels

- **source-verified** — read directly from current `src/farmbench/**`.
- **committed-artifact** — dated snapshot (`lat.md/*.md`, root `README.md`, `CHANGELOG.md`, prompt) used for intent only.
- **runtime-probed** — none.
- **historical** — prior audit families, not used for status.

No material claim asserts runtime success. Source evidence is used only to establish absences and dead callers (for example, no flower specialty in `WORKER_SPECIALTIES:29` and no flower operation in `WORK_ORDER_OPERATIONS:16`).

## Persona / frame used for arithmetic

Seed **1**, ruleset **standard**, shipped default `createRun` opening (owner plus generic hireable roles; no flower-cut specialty), horizon 365 days / 1460 ticks. Seed-3 reference profitability is a whole-farm scripted result, not evidence for this worker entity. No per-cut arithmetic is possible without a flower operation and stem rate.

## Trace boundary summary

- Tool surface: `tools/registry.ts#TOOL_REGISTRY:578`, `#TOOL_BY_NAME:635`, `#availableToolsForState:714`, `#providerVisibleTools:736`, `#exportToolSchemas:802`.
- Dispatch: `runner/dispatcher.ts#invokeTool:832`; `runner/tool-validation.ts#validateToolArgs:39`; `tools/registry-types.ts#normalizeToolArgKeys:325`.
- Workforce: `engine/workforce.ts#WORKER_SPECIALTIES:29`, `#workerSkillFactor:1114`, `#attemptCertification:957`, `#setStandingDuty:296`; `engine/labour-management.ts#hireMarketCandidate:717`, `#hireWorker:22`.
- Scheduler: `engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS:16`; `engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION:234`, `#operatorQualifiedForOperation:270`; `engine/scheduler/machine-capability.ts#machineCapabilityVerdict:95`.
- Labor: `engine/labor.ts#WorkerState`, `#workerAvailable:270`, `#fatigueGainForHours:104`, `#updateWorkerDay:112`, `#settleWorkerPay:169`, `#assertWithholdingReconciled:221`, `#OWNER_OPERATOR_BANDS:289`, `#ownerLaborCostCents:414`, `#HOURS_PER_ORDER_PHASE_TICK:295`, `#NIGHT_FATIGUE_RECOVERY_POINTS`; `engine/labor-system.ts#dailyLaborCycle:134`, `#createLaborSystem:719`, `#runNightDomainPasses:678`.
- Compliance/safety: `engine/labour-compliance.ts#PPE_PROFILES:132`, `#usablePPEQuantity:162`, `#ppeHazardFactor:168`, `#buyPPE:441`, `#LABOUR_FILING_IDS:20`, `#fileLabourFiling:234`, `#advanceLabourComplianceNight:342`; `engine/safety-system.ts#heatInjuryFactor:73`, `#safetyIncidentRate:7`.
- Assignment/crop/settlement: `engine/task-assignments.ts#TASK_KIND_SPECS:55`, `#noShowProbFor:422`, `#reliabilityScoreFor:409`; `engine/delegation.ts#ORG_OWNER_ID:30`; `engine/crop-completion.ts#applyCropWorkOrderCompletion:2394`; `engine/crop-operations.ts#applyFieldOperationCompletion:1203`; `engine/machinery.ts#checkMachineConfigure:701`; `engine/observe.ts#buildObservation:2280`; `engine/tick.ts#runTick:80`; `engine/ledger.ts#postLedgerEntry:141`; `engine/finance/payroll-night.ts#payrollPenaltyNight:19`; `engine/scoring.ts#scoreFarmRun:968`; `engine/state/invariants.ts#assertStateInvariants:102`.

## Verdict accounting

| Stage | Verdict |
|---|---|
| 1 Identity/hiring/discovery | Not functional |
| 2 Qualification | Not functional |
| 3 Availability/no-shows/reliability | Not functional |
| 4 Per-cut hours/work-order binding | Not functional |
| 5 Fatigue/recovery/overtime | Not functional |
| 6 PPE/heat/safety | Not functional |
| 7 Cost posting | Not functional |
| 8 Assignment/delegation/observation | Not functional |
| 9 Crop/implement interaction | Not functional |
| 10 Failure/recovery | Not functional |
| 11 Profit/invariants/repeatability | Not functional |

Overall: **Not functional**. Technical support: **not functional** (generic crew machinery has no flower-cut caller). Economic result: **not verifiable / not demonstrated** (no per-cut wage or bunch revenue). Findings: Critical 2, High 5, Medium 3, Low 1.
