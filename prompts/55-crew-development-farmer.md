# Prompt: The crew-development farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a people builder** whose edge is a skilled, reliable crew — assigning production specialties, certifying and training workers, capping delegated spend, and running standing duty rosters so the right hands do the right work. The purpose is to find out whether this narrower workforce tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/machinery-labor.md` — Worker skill/authority/standing rosters, Worker performance and coaching, Hiring/morale/comp.
- `lat.md/community-welfare.md` — Owner work capacity (delegation alternatives when blocked).
- `lat.md/environmental-systems.md` — Worker safety (certifications gating dangerous work).
- `lat.md/finance.md` — Ledger postings for training, certification, and payroll.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — workforce, labor, and delegation tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night labour passes, delegation, and the public tool surface are supposed to work, and what a developed crew is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this high-skill farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent assigns specialties with skill floors, pays for exams and training, sets spend limits and duty rosters, and watches rolling quality, reliability, and review-discipline scores. It does not set org charts or foreman hierarchies for their own sake, trade, or expand — crew capability is the whole edge, and unlike the large-crew multi-foreman farmer it tests the worker record (specialty, cert, spend, roster, score) rather than the management chart.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_hire_market`, worker records; does the agent see specialties, skills, scores, and gaps?
2. **Specialties** — assigning closed specialties with skill floors and their effect on assigned work.
3. **Certification and training** — seeded exams granting real safety certificates, training spend moving skill.
4. **Spend authority** — per-worker spend limits and approval-required delegation on over-limit orders.
5. **Rosters** — standing duty rotations materialising with seeded attendance inside the Night labour pass.
6. **Scores** — rolling work-quality, attendance-reliability, and review-discipline scores staying deliberately separate, and their effects on settlement and review.
7. **Profit** — does a fixed-seed 365-day year reward developed crews and punish unskilled assignment through quality, incidents, and payroll, or is development cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, Night passes, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a skilled crew. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/workforce.ts#` (`WORKER_SPECIALTIES`, `setWorkerSpecialty`, `attemptCertification`, `setSpendLimit`, `setStandingDuty`, `advanceStandingDuties`, `workerSkillFactor`), `src/farmbench/engine/state/invariants-extra.ts#assertStandingDutiesState`.
- `src/farmbench/engine/worker-performance.ts#` (`advanceWorkerPerformanceNight`, `performanceScore`, `DEFAULT_PERFORMANCE_SCORE`, `delegationQuality`, `DEFAULT_DELEGATION_QUALITY`), `src/farmbench/engine/task-assignments.ts#` (`reliabilityScoreFor`, `DEFAULT_RELIABILITY_SCORE`, `gradeTaskWork`), `src/farmbench/engine/delegation.ts#` (`delegateWorkOrder`, `advanceDelegationNight`).
- `src/farmbench/engine/labour-management.ts#` (`trainWorker`, `moraleBand`, `resignationRisk`, `hireMarketCandidate`, `hireMarketPoolSize`, `hireSurgeMultiplier`), `src/farmbench/engine/labour-ramp.ts#onboardingRampDays`, `src/farmbench/tools/registry/labor.ts#` (`hire_worker`, `promote_worker`, `get_hire_market`, `assign_task`).
- `src/farmbench/tools/registry/workforce.ts#` (`manage_workforce`) and performance tools (`coach_worker`, `warn_worker`, `set_autonomy_policy`, `get_worker_performance`) — are specialty, cert, spend, roster, and threshold arguments expressible?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/runner/conduct.ts#deriveConductProfile` — do gaps, dues, and delegation-quality surface with enabling tools before unskilled hands do critical work?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit foreman hierarchies and delegation politics beyond spend/review mechanics, agronomy depth, or marketing except where a crew decision directly changes them. The lens is whether workforce development is live and economical.

## 6. Deliverables

Create a new folder named `agent-readiness/crew-development-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
