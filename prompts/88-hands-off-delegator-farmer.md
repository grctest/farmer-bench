# Prompt: The hands-off delegator farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: an absentee-by-design manager** whose edge is trust with guardrails — setting foreman autonomy, review thresholds, and auto-verification so most work completes correctly without daily oversight. The purpose is to find out whether this narrower delegation tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/machinery-labor.md` — Worker performance and coaching (autonomy policy, review thresholds, delegation quality), Worker skill/authority (spend limits, approval-required orders).
- `lat.md/community-welfare.md` — Owner work capacity (blocked capabilities, hired-cover alternatives, delegation when unavailable).
- `lat.md/scheduler.md` — Delegation, task lifecycle, and review discipline.
- `lat.md/finance.md` — Ledger postings for delegated work and urgency premiums.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — delegation, task, and workforce tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night delegation passes, and the public tool surface are supposed to work, and what a delegated operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this self-running farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent promotes a foreman, sets autonomy and review thresholds, allows auto-verification of routine work, coaches or warns on drift, and steps in only on critical failures. It does not hire for depth, train skills, or manage production directly — delegation calibration is the whole edge, and unlike the large-crew farmer (who manages many hands and foremen) it tests the autonomy dial on a small crew: how much trust, and at what cost when it breaks.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — delegation quality, performance and reliability scores; does the agent see review discipline?
2. **Foreman setup** — promotion and expanded hiring roles reaching a foreman the autonomy policy can bind.
3. **Autonomy policy** — review thresholds and auto-verify flags gating critical unreviewed work.
4. **Delegation** — work-order delegation with approval-required paths on over-limit orders.
5. **Review** — task grading, coaching and warnings moving rolling quality scores.
6. **Failure modes** — critical unreviewed work failing closed, owner-unavailable fallback to hired cover with urgency premiums.
7. **Profit** — does a fixed-seed 365-day year reward calibrated autonomy and punish blind trust through quality and rework, or is delegation cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, Night passes, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a self-running farm. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/worker-performance.ts#` (`setAutonomyPolicy`, `advanceWorkerPerformanceNight`, `performanceScore`, `delegationQuality`, `coachWorker`, `warnWorker`), `src/farmbench/engine/task-assignments.ts#` (`reliabilityScoreFor`, `gradeTaskWork`), `src/farmbench/engine/delegation.ts#` (`delegateWorkOrder`, `advanceDelegationNight`).
- `src/farmbench/tools/registry/labor.ts#` (`promote_worker`, `hire_worker` role lists) and `set_autonomy_policy`, `coach_worker`, `warn_worker`, `get_worker_performance` — does the review threshold actually gate critical-task auto-verification?
- `src/farmbench/engine/workforce.ts#setSpendLimit` and `APPROVAL_REQUIRED` paths on over-limit delegated orders.
- `src/farmbench/engine/wellbeing-system.ts#isOwnerUnavailable` with `assign_task` and `delegate_work_order` offered as alternatives, and urgency premiums on short-notice hired cover.
- `src/farmbench/engine/observe.ts#buildObservation` (owner view with capabilities, delegation alternatives, delegation-quality readouts) and `src/farmbench/runner/conduct.ts#deriveConductProfile` (`delegationQualityPct`).

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit hiring-market depth, skill training, production planning, or marketing except where a delegation decision directly changes them. The lens is whether hands-off delegation is live and economical.

## 6. Deliverables

Create a new folder named `agent-readiness/hands-off-delegator-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
