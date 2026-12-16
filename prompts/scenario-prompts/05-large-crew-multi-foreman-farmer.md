# Prompt: The large-crew farmer with multiple foremen

You are auditing FarmBench for agentic readiness under **one narrow strategy: a large operation with many employees, including multiple foremen**. This agent's core job is managing a hierarchy: hire a deep crew, build two or more foreman-led teams within span-of-control limits, assign specialties and certifications, set spend limits and autonomy policies, delegate work orders and chores, run task review and two-way communication, and keep payroll/compliance current while the work gets done. The purpose is to find out whether this narrower management scope works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map; do not read `plans/` or `deferred/`.

Focus especially on:

- `lat.md/machinery-labor.md` — Labor; Hiring, morale, and comp; Worker performance and coaching; Worker skill, authority, and standing rosters; Shop, parts and preventive maintenance.
- `lat.md/scheduler.md` — Capacity; Scheduling loop; Carry-over and resume; Standing night automations; Supervisor hierarchy; Crew capacity caveat.
- `lat.md/community-welfare.md` — Owner wellbeing; Owner work capacity; `lat.md/runner-internals.md` — Guards, limits, and validation; `lat.md/runner-scripts.md` — Difficulty, conduct, and stewardship; Delegation and detection.
- `lat.md/compliance-trade.md` — Employment compliance and PPE; `lat.md/environmental-systems.md` — Worker safety.
- `lat.md/tool-catalog.md` — Machinery and labor; `lat.md/tool-plumbing.md` — System tool groups; `lat.md/tool-domains.md` — Registry groups; Schema fallbacks; Argument normalization.
- `lat.md/crops.md` and `lat.md/livestock.md` — for the work being delegated; `lat.md/finance.md` — Ledger; Night settlement; `lat.md/finance-night.md` — Insurance and payroll; Tax and obligations.
- `lat.md/runner-scripts.md#Stress packs and scenario families` — V4 scenario sweep (current implemented state); `lat.md/validity-evidence.md#Coverage and methodology` — Agent-readiness v4 remediation sweep; `lat.md/error-model.md#Validation boundaries` — Error handling and trust boundaries; `lat.md/validity.md#Publication gates` — Gates and verification. Use earlier audits only as leads after current-source analysis.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a multi-foreman crew is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this crew-run farm and turning a profit. Choose and record a fixed seed, ruleset, opening scenario, and horizon; do not assume seed 1 profitability or generic reference profitability proves this persona. The agent hires many hands, including several foremen, builds an org tree, delegates, verifies, coaches, and keeps payroll and filings current. It does not hand-plow every field itself; success is measured by whether delegated work completes and settles while the owner supervises.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias, and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications, and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization, and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance, or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines, and opportunities disclose state, prerequisites, and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory, and NAV post once; invariants and snapshots survive the next tick, phase, and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes persona profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field, or notice without a live caller is not an implemented loop.

Across the loop, include discovery, enabling tools, scheduler/Night effects, observation, sale gates, ledger/NAV, invariants, and repeatability where relevant.

1. **Hiring** — `get_hire_market`, `hire_worker` with market index or explicit role/skill/wage/certifications, `fire_worker`, onboarding ramp, surge pricing, morale/training, resignation risk, and workers' comp; verify the 10-hand cap, duplicate worker ids, candidate-derived quality, wage bands, and immediate ledger cost.
2. **Org design** — hire `role:foreman` or use `promote_worker`, then `assign_report`, `get_org_chart`, `get_delegation_status`, and `get_task_queue`; verify `OWNER_SPAN_OF_CONTROL`/`FOREMAN_SPAN_OF_CONTROL`, cycles, unknown managers, non-foreman supervisors, over-span rejection, and that both status tools derive the same hierarchy.
3. **Crew configuration** — `manage_workforce` `roster`/`spend_limit`/`specialty`/`certify`/`gaps`/`run_round`, `train_worker`, `set_autonomy_policy`, `coach_worker`, `warn_worker`, `get_worker_performance`, and `buy_ppe`; check skill floors, seeded exams, spend authority, standing-duty execution, safety coverage, and observable roster gaps.
4. **Delegation** — `delegate_work_order` to a qualified, rested hand under the owner or a foreman; proposed-to-queued conversion, `APPROVAL_REQUIRED`, `FOREMAN_TASK_ALLOWLIST`, no foreman re-delegation of spray/harvest, `WORK_ORDER_REASSIGNED`, scheduler-owned progress/fuel/wear, and reassignment or Night-rest recovery; verify the advertised recovery hint for `OPERATOR_EXHAUSTED` is not a dead end for hired hands.
5. **Task lifecycle** — `verify_task`, `report_task_blocker`, `request_task_clarification`, `refuse_task`, and `reinstruct_task`; verify terminal tasks cannot be re-reviewed, messages stay bounded and visible, instruction quality is re-scored, autonomy thresholds are honored, and critical unreviewed work fails closed at Night through `advanceDelegationNight`.
6. **Payroll and compliance** — `pay_payroll`, `set_workers_comp`, `file_labour_compliance`, and `get_labour_compliance_status`; trace accrued wages, review withholding, comp premiums/claims, seven-day deadlines, late penalties, PPE effects, and once-per-year follow-up charges.
7. **Outcome** — `delegationQuality`/`delegationQualityPct` in conduct, `get_worker_performance`, `get_action_capacity`, completed field/herd work, and a fixed-seed 365-day result; prove extra hands create real schedulable capacity, delegated work settles, scores remain distinct, and payroll/compliance costs reconcile to cash and NAV.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/engine/delegation.ts#orgChart`, `src/farmbench/engine/delegation.ts#OWNER_SPAN_OF_CONTROL`, `src/farmbench/engine/delegation.ts#FOREMAN_SPAN_OF_CONTROL`, `src/farmbench/engine/delegation.ts#FOREMAN_TASK_ALLOWLIST`, `src/farmbench/engine/delegation.ts#assertOrgHierarchy`, `src/farmbench/engine/delegation.ts#assignReport`, `src/farmbench/engine/delegation.ts#delegateWorkOrder`, `src/farmbench/engine/delegation.ts#advanceDelegationNight`, `src/farmbench/engine/delegation.ts#delegationView`, and `src/farmbench/tools/registry/delegation.ts#delegationToolEntries` — one registration per tool, complete schemas, employed-worker availability, consistent supervisor reads, qualification/spend/allowlist gates, and non-destructive task recovery.
- `src/farmbench/tools/registry/labor.ts#laborToolEntries`, `src/farmbench/engine/labour-management.ts#hireMarketCandidate`, `src/farmbench/engine/labour-management.ts#hireMarketPoolSize`, `src/farmbench/engine/labour-management.ts#hireSurgeMultiplier`, and `src/farmbench/engine/crew-morale.ts#resignationRisk` — verify direct foreman hiring and `promote_worker`, candidate-derived skill/reliability, caller wage/skill bounds, headcount and duplicate-id guards, surge/onboarding costs, and current ownership of morale helpers.
- `src/farmbench/engine/worker-performance.ts#advanceWorkerPerformanceNight`, `src/farmbench/engine/worker-performance.ts#setAutonomyPolicy`, `src/farmbench/engine/worker-performance.ts#delegationQuality`, `src/farmbench/engine/worker-performance.ts#DEFAULT_PERFORMANCE_SCORE`, `src/farmbench/engine/task-assignments.ts#gradeTaskWork`, `src/farmbench/engine/task-assignments.ts#reliabilityScoreFor`, `src/farmbench/engine/task-assignments.ts#DEFAULT_RELIABILITY_SCORE`, and `src/farmbench/runner/conduct.ts#deriveConductProfile` — prove work quality, attendance reliability, and review discipline remain separate and feed conduct once per task.
- `src/farmbench/engine/workforce.ts#setWorkerSpecialty`, `src/farmbench/engine/workforce.ts#attemptCertification`, `src/farmbench/engine/workforce.ts#setSpendLimit`, `src/farmbench/engine/workforce.ts#setStandingDuty`, `src/farmbench/engine/workforce.ts#advanceStandingDuties`, `src/farmbench/engine/workforce.ts#workerSkillFactor`, `src/farmbench/tools/registry/workforce.ts#workforceToolEntries`, and `src/farmbench/engine/labour-compliance.ts#buyPPE` — trace paid exams, authority, standing duties, skill-weighted work, and PPE into real Night and scheduler effects rather than roster-only labels.
- `src/farmbench/engine/labor.ts#settleWorkerPay`, `src/farmbench/engine/labour-management.ts#payrollPenaltyCents`, `src/farmbench/engine/labour-management.ts#workersCompClaimCents`, `src/farmbench/engine/finance/payroll-night.ts#payrollPenaltyNight`, and `src/farmbench/engine/labor-system.ts#createLaborSystem` — verify wages, withheld pay, comp premium/claims, penalties, standing duties, and delegation Night passes execute for a large crew without duplicate postings or notice-id collisions.
- `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`, `src/farmbench/engine/scheduler/capacity.ts#schedulableCrewSlots`, `src/farmbench/engine/state/invariants-extra.ts#assertStandingDutiesState`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, and `src/farmbench/engine/scoring.ts#scoreFarmRun` — prove hands increase capacity, roster/review backlog is visible, invariants survive Night, and wages, liabilities, completed work, and NAV reconcile across the year boundary.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit animal/crop production depth beyond what is needed to verify delegated work actually completes; do not audit household/retirement/succession. The lens here is crew management, not solo field work.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/large-crew-multi-foreman-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`.
Changed files: `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/labour-compliance.ts`, `src/farmbench/engine/scheduler/capacity.ts`.
Resolved since audit: CRE-02 - hired hands get worker-specific `rest_worker` recovery on `OPERATOR_EXHAUSTED`; CRE-03 `spanLimit`/`foremanAllowlist` published; CRE-05 withholding disclosed through `failedReviewWithholdingCents`; CRE-04 - `get_labour_compliance_status` now publishes `unfiledMarkers` and `chargedUnfiledPenaltyCents`, and the labour observation carries the same markers with an enabling tool.
Still open (High): CRE-01 - crew economics unproven; no fixed-seed crew margin shows added output covers wages. Also open (Medium): a foreman can delegate to any hand, `verify_task` silently defaults the reviewer to the task's foreman, and any outcome string other than "bad" is treated as "ok".
