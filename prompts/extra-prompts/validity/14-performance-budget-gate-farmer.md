# Prompt: The performance-budget-gate farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: performance budgets compare against a committed baseline and gate rather than emit advisory profiles**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/validity.md#Calibration and performance` — how budgets and calibration bands are supposed to gate publication.
- `lat.md/validity.md#Performance profile evidence` — the committed baseline and profile comparison contract.
- `lat.md/validity.md#Publication gates` — how a budget breach would reach a publish/no-publish decision.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what performance-budget gating is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Run `scripts/validity-gates.ts --self-check`, inspect the performance profile, then inflate a sampled p95 past the committed baseline tolerance and see whether publication is blocked or only annotated. The audit is not about whether the farm is broadly profitable; it is about whether performance budgeting is live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — read the calibration/performance and profile docs; does the agent see the budgets and committed baseline?
2. **Measure** — run the performance suite on a fixed-seed season; are `PERFORMANCE_BUDGETS` labels exercised?
3. **Per-sample check** — does `checkBudget` compare warmup/median elapsed time against each budget and set `pass`?
4. **Baseline compare** — does `comparePerformanceProfile` compare p95 against `PERFORMANCE_BASELINE` tolerances?
5. **Breach probe** — inflate one p95 past the tolerance; does `comparePerformanceProfile` report a failure?
6. **Calibration gate** — does `calibrationAcceptanceGate` turn calibration band dispositions into a publish decision?
7. **Release wiring** — is any performance/calibration failure part of `validityReleaseReport` or `scripts/release.ts#runReleaseWorkflow`?
8. **Evidence and settlement** — does a budget breach block publication, or only produce an advisory profile?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `PERFORMANCE_BUDGETS` checks run only under `--self-check`, and performance is not a V1–V9 gate, so a budget breach cannot block `farmbench publish`. Specifically verify:

- `src/farmbench/validity/performance.ts#checkBudget` — trace its live callers; does the budget suite run anywhere in the release path?
- `src/farmbench/validity/performance.ts#PERFORMANCE_BASELINE` — is the committed baseline used by any gate, or only compared by the performance script?
- `src/farmbench/validity/performance.ts#comparePerformanceProfile` — trace its live callers; does its failure surface reach the release decision or only the profile output?
- `src/farmbench/validity/calibration.ts#calibrationAcceptanceGate` — is its accept/reject decision wired into publication or only into a report?
- `scripts/validity-gates.ts#runSelfCheck` — note `performance.pass` affects `pass`, but is `--self-check` run by release?
- `scripts/release.ts#runReleaseWorkflow` — does `RELEASE_COMMANDS` run the performance budget suite, or only `calibration-report` and the profile comparison?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `scripts/validity-gates.ts#runSelfCheck` `performance` field and the `comparePerformanceProfile` failures array — the agent must see a specific budget/baseline breach surface as a blocked release; an advisory profile with no gate is the finding.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit nutrient tech trees, marketing or livestock systems except where a performance or calibration rule directly changes them. The lens is whether performance-budget gating is live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/validity/performance-budget-gate/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain (including the caller) or a fixed-seed `--seed 1` dispatcher/script probe showing the observed result.
