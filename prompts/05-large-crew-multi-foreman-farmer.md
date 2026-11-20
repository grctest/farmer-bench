# Prompt: The large-crew farmer with multiple foremen

You are auditing FarmBench for agentic readiness under **one narrow strategy: a large operation with many employees, including multiple foremen**. This agent's core job is managing a hierarchy: hire a deep crew, build two or more foreman-led teams within span-of-control limits, assign specialties and certifications, set spend limits and autonomy policies, delegate work orders and chores, run task review and two-way communication, and keep payroll/compliance current while the work gets done. The purpose is to find out whether this narrower management scope works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/machinery-labor.md` — Labor, Hiring/morale/comp, Worker performance and coaching, Worker skill/authority/standing rosters, Shop.
- `lat.md/scheduler.md` — Capacity, Scheduling loop, Supervisor hierarchy, Standing night automations.
- `lat.md/community-welfare.md` — Owner wellbeing, Owner work capacity; `lat.md/runner-scripts.md` — conduct and delegation quality.
- `lat.md/compliance-trade.md` — Employment compliance and PPE; `lat.md/tool-catalog.md` and `lat.md/tool-domains.md` — labor/delegation tool groups.
- `lat.md/crops.md` and `lat.md/livestock.md` — for the work being delegated.

From these documents first, understand how the world, rulesets (`standard` and `realism_v1`), the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a multi-foreman crew is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this crew-run farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent hires many hands (including several foremen), builds an org tree, delegates, verifies, coaches, and keeps payroll and filings current. It does not hand-plow every field itself; success is measured by whether delegated work completes and settles while the owner supervises.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Hiring** — `hire_worker`, hire-market depth/surge, onboarding ramp, `fire_worker`, morale/training, resignation risk, workers' comp.
2. **Org design** — `assign_report`, `get_org_chart`, `get_delegation_status`, `get_task_queue`; OWNER_SPAN_OF_CONTROL and FOREMAN_SPAN_OF_CONTROL; cycles, unknown managers, non-foreman supervisors, over-span; determine **how a worker actually becomes a foreman** and whether the enabling tool is discoverable.
3. **Crew configuration** — `manage_workforce` actions `roster`, `spend_limit`, `specialty`, `certify`, `gaps`, `run_round`; `set_autonomy_policy`, `coach_worker`, `warn_worker`, `get_worker_performance`; safety certifications and `buy_ppe`.
4. **Delegation** — `delegate_work_order` to a qualified hand under a foreman; `APPROVAL_REQUIRED` on over-limit orders; `FOREMAN_TASK_ALLOWLIST` restrictions (foremen may not re-delegate spray or harvest); `WORK_ORDER_REASSIGNED` notices; proposed → queued conversion.
5. **Task lifecycle** — `verify_task`, `report_task_blocker`, `request_task_clarification`, `refuse_task`, `reinstruct_task`; terminal tasks cannot be re-reviewed; critical unreviewed work fails closed at Night via `advanceDelegationNight`.
6. **Payroll and compliance** — `pay_payroll`, `set_workers_comp`, `file_labour_compliance`, payroll deadlines/penalties, workers' comp claims, onboarding costs.
7. **Outcome** — `delegationQuality`/`delegationQualityPct` in conduct, `get_action_capacity`, fields actually worked, and a profitable 365-day result on a fixed seed.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/delegation.ts` (`orgChart`, `OWNER_SPAN_OF_CONTROL`, `FOREMAN_SPAN_OF_CONTROL`, `assertOrgHierarchy`, `assignReport`, `verifyTask`, `advanceDelegationNight`, `FOREMAN_TASK_ALLOWLIST`, `delegateWorkOrder`, `delegationView`) and `src/farmbench/tools/registry/delegation.ts` — do `get_task_queue` and `get_delegation_status` derive supervisors from the same helper as the docs claim, and do all actions have valid schemas?
- `src/farmbench/engine/worker-performance.ts` (`advanceWorkerPerformanceNight`, `coachWorker`, `warnWorker`, `setAutonomyPolicy`, `delegationQuality`, `DEFAULT_PERFORMANCE_SCORE`), `src/farmbench/engine/task-assignments.ts` (`gradeTaskWork`, `reliabilityScoreFor`, `DEFAULT_RELIABILITY_SCORE`) — the docs insist these three scores stay separate; verify no accidental merge.
- `src/farmbench/engine/workforce.ts` (`WORKER_SPECIALTIES`, `setWorkerSpecialty`, `attemptCertification`, `setSpendLimit`, `setStandingDuty`, `advanceStandingDuties`, `workerSkillFactor`), `src/farmbench/tools/registry/workforce.ts`, `src/farmbench/tools/registry/labor-performance.ts`, `src/farmbench/tools/registry/labor.ts`, `src/farmbench/tools/registry/labor-payroll.ts`, `src/farmbench/tools/registry/labor-training.ts`.
- `src/farmbench/engine/labour-management.ts` (`hireMarketCandidate`, `hireMarketPoolSize`, `hireSurgeMultiplier`, `resignationRisk`, `moraleBand`, `trainWorker`, `workersCompClaimCents`, `PAYROLL_DEADLINE_DAYS`, `payrollPenaltyCents`), `src/farmbench/engine/labour-ramp.ts`, `src/farmbench/engine/labour-compliance.ts`, `src/farmbench/engine/labor.ts`.
- `src/farmbench/runner/dispatcher.ts` (delegation guards, `availableToolsForState`), `src/farmbench/runner/conduct.ts#deriveConductProfile`, `src/farmbench/engine/scheduler/capacity.ts` — do extra hands actually increase schedulable slots and does the conduct score reflect review discipline?
- `src/farmbench/engine/state/invariants-extra.ts#assertStandingDutiesState` and `src/farmbench/engine/observe.ts#buildObservation` — are roster gaps and review backlog visible to the agent each round?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit animal/crop production depth beyond what is needed to verify delegated work actually completes; do not audit household/illness/retirement/succession. The lens here is crew management, not solo field work.

## 6. Deliverables

Create a new folder named `agent-readiness/large-crew-multi-foreman-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
