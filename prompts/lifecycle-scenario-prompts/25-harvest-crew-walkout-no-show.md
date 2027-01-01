# Prompt: The harvest-crew walkout and no-show farmer

You are auditing FarmBench for agentic readiness under **one narrow multi-week lifecycle: seasonal crew quit or repeatedly fail to show during planting or harvest, leaving the farmer short of labour and forced to rehire, reassign or accept lower capacity**. The purpose is to find out whether the labour shock works end-to-end through the public tool surface — not whether the farm is profitable. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/machinery-labor.md#Labor` and `#Hiring, morale, and comp` — hiring, wages, morale, no-show and firing.
- `lat.md/machinery-labor.md#Worker performance and coaching` — reliability, skill and assignment.
- `lat.md/scheduler.md#Capacity` — capacity binding when an operator is absent.
- `lat.md/scheduler.md#Work orders` — what happens to scheduled orders when the assigned worker no-shows.
- `lat.md/finance-night.md#Night and work-order wiring` — payroll and the wage cost of a thin crew.

From these documents first, understand how a worker's attendance affects a bound work order, what rehiring/training costs, and what the farm must do when the crew disappears.

## 2. Adopt the persona

Adopt the perspective of an AI agent facing a sudden labour shortage during a peak work window. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. With a crew scheduled for planting/harvest, have key workers no-show or quit; inspect the failed work orders, hire replacements or temporary help, train them, reassign the owner, and see whether the reduced work can still be completed before the weather window closes. Track lost days, wages and the resulting crop outcome.

## 3. Trace the multi-week loop

Walk each stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real capacity/payroll/status effect, not a notice-only result):

1. **Orientation** — do observations/worker status show the schedule, reliability/no-show risk, skills, certifications and bound work orders?
2. **No-show** — does a worker who fails to appear leave the bound order paused/failed with the documented status rather than silently completing?
3. **Quit / walkout** — can a worker quit/leave, and does that release/mark their orders and remove their capacity?
4. **Re-hire** — does `get_hire_market` / `hire_worker` offer a real replacement with wage, skill and onboarding lag?
5. **Train and certify** — can the farmer train the replacement to the required skill/certification, with real time and cost?
6. **Reassignment** — can the owner/other crew be reassigned to the critical pass, and can standby/contractor capacity be booked?
7. **Morale and fairness** — do scheduling, overtime and wages affect morale and the next no-show probability as documented?
8. **Consequences** — does the missed window change the work outcome (late planting/harvest, fewer acres, quality loss)?
9. **Cost** — do wages, training, contractor and productivity costs post correctly with no double payment?
10. **Evidence** — does a fixed-seed no-show/walkout exercise show the capacity hole and recovery, or is the labour shock cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether the attendance and rehire path is wired to the scheduler. Specifically verify:

- `src/farmbench/engine/task-assignments.ts#noShowProbFor`, `#reliabilityScoreFor` (or the equivalent reliability helper)
- `src/farmbench/engine/workforce.ts` — worker availability, no-show and schedule state
- `src/farmbench/engine/scheduler/index.ts` — work-order binding and no-show handling
- `src/farmbench/engine/worker-performance.ts` — morale, reliability, training and quality
- `src/farmbench/tools/registry/labor.ts` — `hire_worker`, `set_worker_schedule`, `train_worker`, `fire_worker`, `promote_worker`, `get_hire_market`
- Confirm a no-show does not silently charge the full task or complete the order, and that a replacement needs real onboarding time.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on the crew-shortage shock and its scheduling/payroll effect. Do not audit unrelated labour law beyond the employment mechanics it touches. Do not weaken a no-show, wage or certification guard; report the gap instead. Expected no-shows/quits are successful outcomes; a silent full-capacity run is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/lifecycle-scenarios/harvest-crew-walkout-no-show/` under `prompt_results/`. Within it create markdown documents mapping each stage of the crew-shock timeline, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed no-show/rehire exercise showing the observed result.
