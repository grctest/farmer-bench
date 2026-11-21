# Prompt: The preventive herd-health farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a preventive-medicine veterinarian** whose edge is scheduled care — vaccinations, pregnancy checks, lameness scoring, faecal egg counts, and somatic-cell tests run on time with a working vaccine cold chain. The purpose is to find out whether this narrower herd-health tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock-systems.md` — Preventive herd health, Disease and health (vaccination, treatment, withdrawal).
- `lat.md/livestock.md` — Herds (care ages, neglect flags), Dairy and processing.
- `lat.md/community-welfare.md` — Animal care (care tasks, neglect ledgers).
- `lat.md/compliance-trade.md` — Food safety (withdrawal gates on treated animals).
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — herd-health and care tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night herd passes, and the public tool surface are supposed to work, and what a prevention-first herd is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this never-sick herd and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent schedules health tasks by interval, runs diagnostics with noisy results, routes vaccinations properly, keeps the vaccine fridge cold, and watches due-task alerts. It does not formulate rations, breed, or market — prevention is the whole edge, and unlike treatment-focused operators it tests the schedule rather than the cure.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_herd_health_status`, care ages and neglect flags; does the agent see due tasks and coverage?
2. **Scheduling** — adding and rescheduling bounded programme tasks with costs, intervals, and skill floors.
3. **Diagnostics** — running herd diagnostics with seeded noisy results, veterinary-account charges, and result records.
4. **Vaccination routing** — diagnostic-driven vaccination through the disease path and its efficacy.
5. **Cold chain** — vaccine-fridge power dependence and efficacy decay without power.
6. **Coverage** — programme coverage scoring and its effect on disease introduction and sale gates.
7. **Profit** — does a fixed-seed 365-day year reward prevention and punish gaps through disease costs and blocked sales, or is the programme cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, Night passes, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a healthy herd. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/herd-health-programme.ts#` (`HEALTH_TASKS`, `scheduleHealthProgramme`, `runHealthDiagnostic`, `dueHealthTasks`, `healthProgrammeCoverage`).
- `src/farmbench/engine/livestock-disease.ts#` (`HERD_PATHOGENS`, `advanceHerdDisease`, `vaccinateHerd`), `src/farmbench/engine/livestock-health.ts#` (`recordTreatment`, `checkLivestockSaleAllowed`, `withdrawalTicksRemaining`), `src/farmbench/engine/herd-work.ts#advanceHerdWorkNight` (fridge warming without power).
- `src/farmbench/engine/care.ts#` (`CARE_TASK_SPECS`, `careStatus`, `herdIsNeglected`, `careDutyCoverage`), `src/farmbench/engine/observe.ts#buildObservation` (health and care alerts with enabling tools).
- `src/farmbench/tools/registry/herd-work.ts#herdWorkToolEntries` and the health-programme tools (`schedule_health_programme`, `run_herd_diagnostic`, `get_herd_health_status`) — are task, diagnostic, and skill-floor arguments expressible?
- Night-pass wiring in `src/farmbench/engine/labor-system.ts#runNightDomainPasses` — do health and care passes run on owner-only farms as well as crewed ones?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit ration formulation, breeding, housing, or price strategy except where a health decision directly changes them. The lens is whether preventive care is live and economical.

## 6. Deliverables

Create a new folder named `agent-readiness/preventive-herd-health-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
