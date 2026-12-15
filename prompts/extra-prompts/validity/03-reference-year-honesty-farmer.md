# Prompt: The reference-year-honesty farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: reference-year artifacts are recomputed from committed seeds (finalHash, outcome, NAV, profit, harvested-lot counts) and checked for drift, while the check deliberately enforces no profitability floor**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/validity-evidence.md#Baselines` — how a reference-year baseline is produced and which committed artifacts must be independently recomputed.
- `lat.md/validity.md#Publication gates` — the gate that decides whether reference-year evidence is sufficient, and the 1-cent published floor that polices the `profitable` flag rather than requiring a profit.
- `lat.md/scripts-and-tooling.md#Calibration and release` — where the reference-year drift check and the release workflow run.

From these documents first, understand how the world, the four-phase clock, the relevant validity contract, and the repository's scripts and public tool surface are supposed to work, and what independent reference-year recomputation is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Generate the reference year from a committed seed via `scripts/reference-year.ts`, independently recompute its attempts with `scripts/reference-year-common.ts#computeReferenceAttempts`, and check drift with `scripts/check-reference-year.ts` — the evidence path, not a publish tool (publication runs through `scripts/release.ts#runReleaseWorkflow`). Confirm the 1-cent published floor only polices the `profitable` flag (no minimum-profit rejection) and check that numeric evidence fields are compared honestly rather than only the `profitable` boolean. The audit is not about whether the farm is broadly profitable; it is about whether reference-year recomputation is live, observable and honest.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — from the docs, list every artifact field that must be recomputed: finalHash, outcome, NAV, profit and harvested-lot counts.
2. **Reference run** — does `scripts/reference-year.ts` from a committed seed produce a readable artifact containing those fields?
3. **Artifact read** — trace `scripts/reference-year-common.ts#readReferenceArtifact`; is the committed artifact parsed and validated rather than trusted?
4. **Independent recompute** — trace `computeReferenceAttempts`; are the numbers derived from the seed and artifact, not copied from an assertion?
5. **Drift check** — trace `scripts/check-reference-year.ts`; which recorded fields are actually compared for drift?
6. **Boolean-only probe** — try mismatched NAV/profit/lot figures paired with a consistent `profitable` boolean; does the check pass or fail?
7. **Profitability-floor probe** — try an unprofitable reference year; confirm no floor rejects it, and that publication is a script, not a public tool.
8. **Evidence and settlement** — does a fixed-seed 365-day year produce an observable pass/fail from the drift check, or is recomputation cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** the check may compare only a recorded `profitable` boolean for drift, so mismatched NAV/profit/lot figures paired with a consistent boolean can pass; probe whether the numeric fields are truly compared, and note the check deliberately enforces no profitability floor. Specifically verify:

- `src/farmbench/validity/gates.ts#ReferencePolicyEvidence` — find its live callers; is this evidence recomputed from artifacts and does it gate any release decision?
- `scripts/reference-year-common.ts#computeReferenceAttempts` — find its live callers; is it the single source of recomputed reference numbers?
- `scripts/reference-year-common.ts#readReferenceArtifact` — is the committed artifact actually read and validated, not trusted as supplied?
- `scripts/check-reference-year.ts` — name this as the evidence path; trace exactly which recorded fields are compared and confirm there is no minimum-profit floor (the 1-cent floor only rejects a dishonest `profitable` flag).
- Confirm any reported profitability constrains a release decision rather than only being displayed in prose.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Does the reference-year drift verdict surface as a gating status in `scripts/validity-gates.ts` / `scripts/release.ts#runReleaseWorkflow`, or only as console output from `scripts/check-reference-year.ts`?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit nutrient tech trees, marketing or livestock systems except where reference-year recomputation directly changes them. The lens is whether reference-year honesty is live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/validity/reference-year-honesty/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher/script probe showing the observed result.
