# Prompt: The seasonal-hiring farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a peak-season staff manager** whose edge is timing the labour market — hiring into depth, riding onboarding ramps, protecting morale, and settling payroll inside deadlines around planting and harvest peaks. The purpose is to find out whether this narrower hiring tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/machinery-labor.md` — Hiring, morale, and comp (market depth, onboarding, payroll, workers-comp, emergencies), Labor.
- `lat.md/scheduler.md` — Capacity (crew availability as the work-order constraint).
- `lat.md/finance.md` — Ledger postings for wages, premiums, penalties, and claims.
- `lat.md/environmental-systems.md` — Worker safety (certifications new hires may lack).
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — labor tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night labour passes, and the public tool surface are supposed to work, and what a well-staffed peak season is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this never-shorthanded farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent hires ahead of peaks, respects onboarding ramps, watches morale and resignation risk, covers after-hours emergencies, and pays on time. It does not train skills, set specialties, or manage production — hiring timing is the whole edge, and unlike the crew-development farmer (who builds capability) it tests market timing: depth, ramps, and retention.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_hire_market`, crew roster, fatigue and pay state; does the agent see depth and gaps?
2. **Market timing** — hiring-pool size, surge multipliers, and candidate skill versus peak needs.
3. **Onboarding** — ramp days before new hands reach full productivity.
4. **Morale and retention** — morale bands, resignation risk, and their labour-supply effects.
5. **Payroll** — pay settlement inside deadlines, penalty math, workers-comp premiums and claims.
6. **Emergencies** — after-hours coverage, urgency premiums when the owner is unavailable, labour reserves.
7. **Profit** — does a fixed-seed 365-day year reward timely hiring and punish late or thin crews through capacity, quality, and payroll cost, or is timing cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, Night passes, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a staffed season. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/labour-management.ts#` (`hireMarketCandidate`, `hireMarketPoolSize`, `hireSurgeMultiplier`, `moraleBand`, `resignationRisk`, `trainWorker`, `workersCompPremiumCents`, `workersCompClaimCents`, `PAYROLL_DEADLINE_DAYS`, `payrollPenaltyCents`, `resolveNightEmergency`, `setLabourReserve`), `src/farmbench/engine/labour-ramp.ts#onboardingRampDays`.
- `src/farmbench/engine/labor.ts#` (`WorkerState`, `updateWorkerDay`, `settleWorkerPay`, `workerAvailable`), `src/farmbench/engine/labor-system.ts#createLaborSystem`, `src/farmbench/engine/scheduler/capacity.ts` (crew as work-order constraint).
- `src/farmbench/tools/registry/labor.ts#` (`hire_worker`, `get_hire_market`, `assign_task`) — are candidate, skill, surge, and reserve arguments expressible?
- `src/farmbench/engine/observe.ts#buildObservation` (crew hints on owner-only farms, labour rejections naming enabling tools).
- Night-pass injury, pay, and emergency settlement in `src/farmbench/engine/wellbeing-system.ts#` and finance passes as they touch hired hands.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit skill training, specialty assignment, safety exposure management, or production planning except where a hiring decision directly changes them. The lens is whether hiring timing is live and economical.

## 6. Deliverables

Create a new folder named `agent-readiness/seasonal-hiring-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
