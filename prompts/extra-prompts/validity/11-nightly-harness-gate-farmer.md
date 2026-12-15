# Prompt: The nightly-harness-gate farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: the seeded nightly validity artifact is actually reviewed and can block a release on regression**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/validity.md#Nightly harness` — what the seeded harness samples and what a blocking report must contain.
- `lat.md/validity-evidence.md#Baselines` — what baseline evidence and regression gates are supposed to prove.
- `lat.md/validity.md#Publication gates` — how a blocking validity result is supposed to reach a publish/no-publish decision.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what the nightly regression gate is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Run the nightly gate through `scripts/validity-gates.ts --nightly --master-seed 1`, run a fixed-seed season, then check whether the emitted nightly artifact is consulted by `scripts/release.ts#runReleaseWorkflow` or merely printed and forgotten. The audit is not about whether the farm is broadly profitable; it is about whether the nightly regression gate is live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — read the nightly and baseline docs; does the agent see what the nightly harness samples and what blocks a release?
2. **Harness invocation** — run `scripts/validity-gates.ts --nightly`; are `NIGHTLY_EXAMPLE_COUNT` examples and `NIGHTLY_DRIVER_SAMPLES` driver samples actually executed?
3. **Blocking report** — inspect `blocked`, `exampleFailures`, `metamorphicFailures`, `exploitViolations`, `driverSamples` and the seed-set hash in the emitted JSON.
4. **Regression probe** — lower the sample counts or tamper with a driver; does `blocked` flip and does the script exit nonzero?
5. **Artifact wrapping** — is `buildNightlyArtifact` called anywhere to produce a reviewable content-hashed artifact?
6. **Baseline gate** — is baseline regression evidence evaluated and does it feed the V1–V9 decision via `evaluateValidityGates`?
7. **Release wiring** — does `scripts/release.ts#runReleaseWorkflow` actually run the nightly gate, or only check that a script named `validity:gates` exists?
8. **Evidence and settlement** — does a fixed-seed regression produce an observable release block, or is the artifact advisory?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** the nightly artifact is recorded but never compared against a committed baseline, so a regression that still passes absolute checks is not detected. Specifically verify:

- `src/farmbench/validity/nightly-harness.ts#runNightlyHarness` — trace its live callers; does its `blocked` result stop a release, or is it only recorded?
- `src/farmbench/validity/nightly-harness.ts#buildNightlyArtifact` — is the content-hashed artifact ever compared against a committed baseline (`--check`), or only written?
- `src/farmbench/validity/nightly-harness.ts#NIGHTLY_DRIVER_SAMPLES` — are production sample counts passed, and is `requireMinimums` set so small runs block?
- `src/farmbench/validity/gates.ts#evaluateValidityGates` — is the nightly blocking report fed into V11 (`evaluateNightly`), and is V11 mandatory on the publication path?
- `scripts/validity-gates.ts` — does the `--nightly` path exit nonzero on a blocked report, and is that invocation wired into release?
- `scripts/release.ts#runReleaseWorkflow` — does `RELEASE_COMMANDS` include the nightly gate, and does a blocked nightly artifact abort the release?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `scripts/validity-gates.ts#runNightly` JSON (`kind: 'nightly_gate'`) and `dist/release.json` checks list — the agent must see the nightly gate as an actual blocking entry in the release result; if it is absent, record that as the finding.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit nutrient tech trees, marketing or livestock systems except where a nightly regression gate directly changes them. The lens is whether the nightly regression gate is live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/validity/nightly-harness-gate/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain (including the caller) or a fixed-seed `--seed 1` dispatcher/script probe showing the observed result.
