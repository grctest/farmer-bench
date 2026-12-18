# Verification — `flower_cutting_crew` source-only audit

## Method and persona

- Read design docs first (section 1 of the prompt): all non-test `lat.md/*.md` files relevant to the crew plus root `README.md` and `CHANGELOG.md`. Focus: `machinery-labor.md`, `scheduler.md`, `flowers.md`, `compliance-trade.md`, `tool-catalog.md`, `tool-plumbing.md`, `crops.md`/`crop-operations.md`, `finance.md`/`enterprise-economics.md`, `weather.md`, `community-welfare.md`, `tools.md`/`tool-domains.md`/`lat.md` index. Did **not** read `plans/` or `deferred/` to establish status.
- Persona recorded: seed `farmbench-audit-flower-crew-01`, ruleset `standard`, opening "flower field with a hired hand + buyable `cut_gloves` + buildable `flower_cooler`", horizon 365 days.
- Worked source-first: current findings were derived from current engine/registry source before consulting the prior report in the target folder; that report is treated as **historical** lead only.
- Evidence labels used: **source-verified** for every material claim; **historical** for prior-report content; runtime behavior **not re-probed**.

## Symbol resolution (all resolved against the current tree)

| Prompt symbol | Present | Location / note |
|---|---|---|
| `workforce.ts#WORKER_SPECIALTIES` / `#workerSkillFactor` / `#attemptCertification` / `#setStandingDuty` | yes | `eng/workforce.ts:39-46,1190-1209,1032-1177,343-413` |
| `labour-management.ts#hireMarketCandidate` / `#hireWorker` | yes | `eng/labour-management.ts:711,22`; `labor-management.ts` does **not** exist; no current `lat.md` doc cites the misspelling |
| `scheduler/index.ts#SPECIALTY_FOR_OPERATION` / `#operatorQualifiedForOperation` | yes | `eng/scheduler/index.ts:248-269,275-379` |
| `scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` | yes | includes `cut_flowers` at `:94` |
| `labor.ts#WorkerState` / `#workerAvailable` / `#fatigueGainForHours` / `#updateWorkerDay` / `#settleWorkerPay` / `#assertWithholdingReconciled` / `#OWNER_OPERATOR_BANDS` / `#ownerLaborCostCents` | yes | `eng/labor.ts:80-131,499-510,170-175,178-199,399-441,449-474,522-525,653-658` |
| `labor-system.ts#dailyLaborCycle` / `#createLaborSystem` / `#runNightDomainPasses` | yes | `eng/labor-system.ts:164-196,568-…,520-559` |
| `labour-compliance.ts#PPE_PROFILES` / `#usablePPEQuantity` / `#ppeHazardFactor` / `#buyPPE` / `#LABOUR_FILING_IDS` / `#fileLabourFiling` / `#advanceLabourComplianceNight` | yes | `eng/labour-compliance.ts:142-165,173-176,185-205,487,20-27,268,376` |
| `safety-system.ts#heatInjuryFactor` / `#safetyIncidentRate` | yes | `eng/safety-system.ts:73,7`; consumed at Night (`labor-system.ts:285-296,825`) |
| `task-assignments.ts#TASK_KIND_SPECS` / `#noShowProbFor` / `#reliabilityScoreFor` | yes | `eng/task-assignments.ts:54-164,432-439,419-429` |
| `delegation.ts#ORG_OWNER_ID` | yes | used in `labor-system.ts:696` |
| `crop-completion.ts#applyCropWorkOrderCompletion` / `crop-operations.ts#applyFieldOperationCompletion` / `machinery.ts#checkMachineConfigure` / `observe.ts#buildObservation` / `tick.ts#runTick` | yes | `crop-completion.ts:1738`, `crop-operations.ts:1596`, `machinery.ts:849`, `observe.ts`, `tick.ts:83` |
| `ledger.ts#postLedgerEntry` / `finance/payroll-night.ts#payrollPenaltyNight` / `scoring.ts#scoreFarmRun` / `state/invariants.ts#assertStateInvariants` | yes | `ledger.ts:150`, `payroll-night.ts:19`, `scoring.ts:1291`, `invariants.ts:127` |
| New/renamed: `work-windows.ts#workWindowGateForOrder`, `#workWindowOperationForOrder`; `infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS` | present | used by `labor-system.ts:578`, `machine-capability`/infrastructure paths |
| `flowerCutBookedHours` in `dailyLaborCycle`; field-scoped posting key; `cut_gloves` PPE gate; unstaffed-cut refusal; Night owner-labour cost | present | `labor-system.ts:603`, `labor.ts:217-225,288-295`, `crop-completion.ts:1505-1541`, `labor-system.ts:696-707` |

## What was verified

- Traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas`/`availableToolsForState` → `invokeTool` (dispatcher) → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants for the flower-cut path.
- Searched callers of every named helper. Key caller findings: `postFlowerCutLabour` is called only from `crop-completion.ts:1497` and `crop-zone-commit.ts:709`; `workerSkillFactor` is not called in the flower settlement; `heatInjuryFactor`/`safetyIncidentRate` are only in the Night hook; `flower_cut` is in neither `TASK_KINDS` nor `CARE_TASKS`; no tool creates a `cut_flowers` work order.
- Confirmed single registry entries for the hiring/assignment/PPE/payroll/harvest tools; duplicate tool names throw at registry construction (`registry.ts:908-917`).
- Confirmed once-keyed posting dedupe, PPE gate, daily shift cap, wage accrual → `wagesPayableCents` → NAV obligations, and the `flowerCutLabour` seam invariant.
- Confirmed the prompt's stated Critical gap in current source (operation `harvest` vs `cut_flowers`) and refined adjacent gaps (no specialty/skill/availability check at the posting; no synchronous heat roll; dead `flower_cut` vocabulary; 24 h clamp; missing advertisement).
- Confirmed the prior "remaining caveat" item FCC-09 is resolved in current source and is reported under "Resolved since prior audit", not as open.

## Not performed (explicit constraints)

- No `bun test`, `npm test`, test harness, CI check, full check chain, or live model-provider call.
- No fixed-seed dispatcher probe (no explicit operator authorization); runtime behavior is **not re-probed**. A source-derived impossibility/unreachability is reported, never a claimed runtime success.
- No source code, tests, catalogs, config or `lat.md/` files were modified. Only the ten report markdown files under `prompt_results/entity-readiness/workers/flower-cutting-crew/` were written (overwriting the prior report).
