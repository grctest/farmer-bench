# Prompt: The carryover-resume farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: paused and overdue orders follow bounded resume and cancel rules**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/scheduler.md#Carry-over and resume` — how paused and overdue orders resume or cancel across days.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what bounded resume/cancel rules are supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent pauses orders, sets resume conditions, and lets days pass to see when they auto-resume or auto-cancel. It checks that the machine-hold and overdue-cancel day bounds are honored and that generic cancels cannot bypass the decision. The audit is not about whether the farm is broadly profitable; it is about whether resume/cancel rules are live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does the agent see paused orders, their resume conditions and age in days?
2. **Set conditions** — does `setResumeConditions` record conditions the agent can later inspect?
3. **Condition check** — does `resumeConditionsMet` gate auto-resume on real state?
4. **Auto resume** — does `autoResumeDecision` resume only when conditions and bounds allow?
5. **Machine hold** — is `MACHINE_HOLD_DAYS` honored before a held order can resume?
6. **Overdue cancel** — is `OVERDUE_AUTO_CANCEL_DAYS` honored before an overdue order cancels?
7. **Bypass probe** — can a generic cancel path or a night pass skip the resume decision?
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that the rules hold, or is it cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** the resume decision may be bypassed by generic cancel paths and night passes. Specifically verify:

- `src/farmbench/engine/scheduler/carry-over.ts#setResumeConditions` — find its live callers and confirm conditions persist.
- `src/farmbench/engine/scheduler/carry-over.ts#resumeConditionsMet`, `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` — confirm they gate every resume.
- `src/farmbench/engine/scheduler/carry-over.ts#OVERDUE_AUTO_CANCEL_DAYS`, `src/farmbench/engine/scheduler/carry-over.ts#MACHINE_HOLD_DAYS` — confirm the day bounds are enforced, not advisory.
- Trace generic cancel and night-pass paths to confirm none skip the resume decision.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see the relevant state and enabling tools before it acts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit nutrient or market tech trees except where carry-over directly changes them. The lens is whether bounded resume and cancel rules are live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/operations/carryover-resume-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
